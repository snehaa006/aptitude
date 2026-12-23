/**
 * The challenge engine.
 *
 * This is the Postgres version's `submit_challenge_attempt`, `get_daily_challenge`
 * and friends, moved into the Worker. The guarantees are unchanged; only the
 * mechanism differs. Where Postgres used RLS, every statement here binds the
 * authenticated user's id explicitly, and the Worker is the only process with a
 * database binding.
 */

import { addDays, dateRange, userToday } from './dates'
import { newId, nowSql } from './auth'
import { validateAnswer, type Validator } from './validators'

export interface SessionUser {
  id: string
  email: string
  name: string
  selected_level: number
  timezone: string
  age_group: string | null
  occupation: string | null
  is_admin: number
  onboarded_at: string | null
  /** JSON array of game slugs whose tutorial this user has already seen. */
  seen_tutorials: string | null
}

interface ChallengeRow {
  id: string
  title: string
  description: string
  difficulty: number
  challenge_type: string
  instructions: string
  question_data: string
  hints: string
  explanation: string
  points: number
  estimated_seconds: number
  scheduled_date: string
  category_slug: string
  category_name: string
  category_icon: string
}

interface StreakRow {
  current_streak: number
  longest_streak: number
  last_completed_date: string | null
  streak_freezes: number
  total_completed: number
}

const CHALLENGE_COLUMNS = `
  c.id, c.title, c.description, c.difficulty, c.challenge_type, c.instructions,
  c.question_data, c.hints, c.explanation, c.points, c.estimated_seconds,
  c.scheduled_date,
  cat.slug AS category_slug, cat.name AS category_name, cat.icon AS category_icon
`

function parseJson<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback
  try {
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

/**
 * The client-facing shape of a challenge. Note what is absent: no answer, and
 * no hint text — only a count, so a user cannot read ahead in the payload.
 */
function toPublicChallenge(row: ChallengeRow) {
  const hints = parseJson<unknown[]>(row.hints, [])
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    difficulty: row.difficulty,
    challenge_type: row.challenge_type,
    instructions: row.instructions,
    question_data: parseJson<Record<string, unknown>>(row.question_data, {}),
    points: row.points,
    estimated_seconds: row.estimated_seconds,
    scheduled_date: row.scheduled_date,
    hint_count: Array.isArray(hints) ? hints.length : 0,
    category: {
      slug: row.category_slug,
      name: row.category_name,
      icon: row.category_icon,
    },
  }
}

// ---------------------------------------------------------------------------
// Today's challenge
// ---------------------------------------------------------------------------

export async function getDailyChallenge(db: D1Database, user: SessionUser) {
  const today = userToday(user.timezone)

  const row = await db
    .prepare(
      `SELECT ${CHALLENGE_COLUMNS}
       FROM challenges c
       JOIN challenge_categories cat ON cat.id = c.category_id
       WHERE c.status = 'published'
         AND c.scheduled_date = ?
         AND c.difficulty = ?
       LIMIT 1`,
    )
    .bind(today, user.selected_level)
    .first<ChallengeRow>()

  if (!row) {
    // Graceful fallback: nothing authored for this level today.
    return {
      available: false,
      date: today,
      level: user.selected_level,
      reason: 'no_challenge_scheduled',
    }
  }

  const attempt = await db
    .prepare(
      `SELECT is_correct, points_earned, hints_used, completed_at
       FROM user_challenge_attempts
       WHERE user_id = ? AND counted_for_day = ?
       LIMIT 1`,
    )
    .bind(user.id, today)
    .first<{
      is_correct: number
      points_earned: number
      hints_used: number
      completed_at: string
    }>()

  return {
    available: true,
    date: today,
    completed: Boolean(attempt),
    completed_attempt: attempt
      ? {
          is_correct: Boolean(attempt.is_correct),
          points_earned: attempt.points_earned,
          hints_used: attempt.hints_used,
          completed_at: attempt.completed_at,
        }
      : null,
    challenge: toPublicChallenge(row),
  }
}

// ---------------------------------------------------------------------------
// Hints, one at a time
// ---------------------------------------------------------------------------

export async function getHint(
  db: D1Database,
  user: SessionUser,
  challengeId: string,
  index: number,
) {
  const today = userToday(user.timezone)

  const row = await db
    .prepare(
      `SELECT hints FROM challenges
       WHERE id = ? AND status = 'published' AND scheduled_date <= ?`,
    )
    .bind(challengeId, today)
    .first<{ hints: string }>()

  if (!row) throw new HttpError(404, 'Challenge not available')

  const hints = parseJson<{ text: string }[]>(row.hints, [])
  if (!Number.isInteger(index) || index < 0 || index >= hints.length) {
    throw new HttpError(404, 'No such hint')
  }

  return { index, total: hints.length, hint: hints[index] }
}

// ---------------------------------------------------------------------------
// Submission
// ---------------------------------------------------------------------------

export async function submitAttempt(
  db: D1Database,
  user: SessionUser,
  args: {
    challengeId: string
    answer: unknown
    hintsUsed: number
    timeSpentSeconds: number
  },
) {
  const today = userToday(user.timezone)

  const challenge = await db
    .prepare(
      `SELECT c.id, c.difficulty, c.points, c.scheduled_date, c.explanation, c.hints,
              c.question_data, a.answer_data, a.validator
       FROM challenges c
       JOIN challenge_answers a ON a.challenge_id = c.id
       WHERE c.id = ?
         AND c.status = 'published'
         AND c.scheduled_date IS NOT NULL
         AND c.scheduled_date <= ?`,
    )
    .bind(args.challengeId, today)
    .first<{
      id: string
      difficulty: number
      points: number
      scheduled_date: string
      explanation: string
      hints: string
      question_data: string
      answer_data: string
      validator: string
    }>()

  if (!challenge) throw new HttpError(404, 'Challenge not available')

  const hintTotal = parseJson<unknown[]>(challenge.hints, []).length
  const hintsUsed = Math.min(Math.max(Math.trunc(args.hintsUsed) || 0, 0), hintTotal)
  const timeSpent = Math.max(Math.trunc(args.timeSpentSeconds) || 0, 0)

  const isCorrect = validateAnswer(
    challenge.validator as Validator,
    args.answer,
    parseJson<unknown>(challenge.answer_data, {}),
    parseJson<unknown>(challenge.question_data, {}),
  )

  // Daily credit requires today's challenge, at the user's own level, with no
  // credit taken yet today. The unique index is the real guard; this check just
  // avoids a pointless failed insert in the common case.
  const isTodaysOwn = challenge.scheduled_date === today && challenge.difficulty === user.selected_level
  const alreadyCredited = await db
    .prepare(
      `SELECT 1 AS hit FROM user_challenge_attempts
       WHERE user_id = ? AND counted_for_day = ? LIMIT 1`,
    )
    .bind(user.id, today)
    .first<{ hit: number }>()

  let counts = isTodaysOwn && !alreadyCredited
  let points = counts ? awardPoints(challenge.points, challenge.difficulty, isCorrect, hintsUsed) : 0

  const attemptId = newId()
  const answerJson = JSON.stringify(args.answer ?? {})

  const insert = (countedForDay: string | null, pts: number) =>
    db
      .prepare(
        `INSERT INTO user_challenge_attempts
           (id, user_id, challenge_id, submitted_answer, is_correct,
            hints_used, points_earned, time_spent_seconds, counted_for_day, completed_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        attemptId,
        user.id,
        challenge.id,
        answerJson,
        isCorrect ? 1 : 0,
        hintsUsed,
        pts,
        timeSpent,
        countedForDay,
        nowSql(),
      )
      .run()

  try {
    await insert(counts ? today : null, points)
  } catch (err) {
    // Two submissions raced for the same day. The loser is stored as practice.
    if (!isUniqueViolation(err)) throw err
    counts = false
    points = 0
    await insert(null, 0)
  }

  let streak = await readStreak(db, user.id)
  let freezeUsed = false

  if (counts) {
    const next = advanceStreak(streak, today)
    freezeUsed = next.freezeUsed
    await db
      .prepare(
        `UPDATE user_streaks
         SET current_streak = ?, longest_streak = ?, last_completed_date = ?,
             streak_freezes = ?, total_completed = total_completed + 1, updated_at = ?
         WHERE user_id = ?`,
      )
      .bind(
        next.current,
        Math.max(streak.longest_streak, next.current),
        today,
        next.freezes,
        nowSql(),
        user.id,
      )
      .run()

    await db
      .prepare(`UPDATE user_points SET total_points = total_points + ?, updated_at = ? WHERE user_id = ?`)
      .bind(points, nowSql(), user.id)
      .run()

    streak = await readStreak(db, user.id)
  }

  const newAchievements = await evaluateAchievements(db, user.id)
  const totals = await db
    .prepare(`SELECT total_points FROM user_points WHERE user_id = ?`)
    .bind(user.id)
    .first<{ total_points: number }>()

  // Safe to disclose now: the attempt is recorded and the day's credit is spent.
  return {
    attempt_id: attemptId,
    is_correct: isCorrect,
    counted_for_day: counts ? today : null,
    was_practice: !counts,
    points_earned: points,
    correct_answer: parseJson<Record<string, unknown>>(challenge.answer_data, {}),
    explanation: parseJson<Record<string, unknown>>(challenge.explanation, {}),
    hints_used: hintsUsed,
    streak: {
      current: streak.current_streak,
      longest: streak.longest_streak,
      freezes: streak.streak_freezes,
      freeze_used: freezeUsed,
      total_completed: streak.total_completed,
    },
    new_achievements: newAchievements,
    total_points: totals?.total_points ?? 0,
  }
}

/**
 * Consistency and unaided thinking are rewarded; speed is not scored at all.
 * Submitting completes the day whether or not the answer was right — accuracy
 * is tracked separately, so a wrong answer costs accuracy but not the chain.
 */
export function awardPoints(
  base: number,
  difficulty: number,
  isCorrect: boolean,
  hintsUsed: number,
): number {
  if (!isCorrect) return 10 // showing up still counts

  let points = base + (difficulty - 1) * 10
  if (hintsUsed === 0) {
    points += Math.round(base * 0.3)
  } else {
    points -= Math.min(Math.round(base * 0.15) * hintsUsed, Math.round(base * 0.5))
  }
  return Math.max(points, 0)
}

export function advanceStreak(
  streak: Pick<StreakRow, 'current_streak' | 'last_completed_date' | 'streak_freezes'>,
  today: string,
): { current: number; freezes: number; freezeUsed: boolean } {
  const last = streak.last_completed_date

  if (last === addDays(today, -1)) {
    return { current: streak.current_streak + 1, freezes: streak.streak_freezes, freezeUsed: false }
  }
  if (last === addDays(today, -2) && streak.streak_freezes > 0) {
    // Exactly one day missed, and a freeze is available to cover it.
    return { current: streak.current_streak + 1, freezes: streak.streak_freezes - 1, freezeUsed: true }
  }
  if (last === today) {
    return { current: streak.current_streak, freezes: streak.streak_freezes, freezeUsed: false }
  }
  // First ever, or the chain broke beyond what a freeze can repair.
  return { current: 1, freezes: streak.streak_freezes, freezeUsed: false }
}

async function readStreak(db: D1Database, userId: string): Promise<StreakRow> {
  const row = await db
    .prepare(
      `SELECT current_streak, longest_streak, last_completed_date, streak_freezes, total_completed
       FROM user_streaks WHERE user_id = ?`,
    )
    .bind(userId)
    .first<StreakRow>()

  return (
    row ?? {
      current_streak: 0,
      longest_streak: 0,
      last_completed_date: null,
      streak_freezes: 0,
      total_completed: 0,
    }
  )
}

// ---------------------------------------------------------------------------
// Achievements
// ---------------------------------------------------------------------------

interface AchievementRow {
  id: string
  slug: string
  name: string
  description: string
  icon: string
  milestone_type: string
  milestone_value: number
  category_slug: string | null
  difficulty: number | null
  points_reward: number
}

export async function evaluateAchievements(db: D1Database, userId: string) {
  const [streak, points, candidates] = await Promise.all([
    readStreak(db, userId),
    db
      .prepare(`SELECT total_points FROM user_points WHERE user_id = ?`)
      .bind(userId)
      .first<{ total_points: number }>(),
    db
      .prepare(
        `SELECT a.* FROM achievements a
         WHERE NOT EXISTS (
           SELECT 1 FROM user_achievements ua
           WHERE ua.user_id = ? AND ua.achievement_id = a.id
         )
         ORDER BY a.sort_order`,
      )
      .bind(userId)
      .all<AchievementRow>(),
  ])

  const pending = candidates.results ?? []
  if (pending.length === 0) return []

  // Only compute the expensive counts if some unmet achievement needs them.
  const needs = new Set(pending.map((a) => a.milestone_type))
  const counts = {
    noHint: needs.has('no_hint_solves') ? await countNoHintSolves(db, userId) : 0,
    byCategory: needs.has('category_completed') ? await countByCategory(db, userId) : new Map<string, number>(),
    byDifficulty: needs.has('difficulty_completed') ? await countByDifficulty(db, userId) : new Map<number, number>(),
  }

  const unlocked = pending.filter((a) => {
    switch (a.milestone_type) {
      case 'challenges_completed':
        return streak.total_completed >= a.milestone_value
      case 'streak_days':
        return streak.current_streak >= a.milestone_value
      case 'points_total':
        return (points?.total_points ?? 0) >= a.milestone_value
      case 'no_hint_solves':
        return counts.noHint >= a.milestone_value
      case 'category_completed':
        return (counts.byCategory.get(a.category_slug ?? '') ?? 0) >= a.milestone_value
      case 'difficulty_completed':
        return (counts.byDifficulty.get(a.difficulty ?? -1) ?? 0) >= a.milestone_value
      default:
        return false
    }
  })

  if (unlocked.length === 0) return []

  const stamp = nowSql()
  await db.batch(
    unlocked.map((a) =>
      db
        .prepare(
          `INSERT OR IGNORE INTO user_achievements (user_id, achievement_id, unlocked_at)
           VALUES (?, ?, ?)`,
        )
        .bind(userId, a.id, stamp),
    ),
  )

  const reward = unlocked.reduce((sum, a) => sum + a.points_reward, 0)
  if (reward > 0) {
    await db
      .prepare(`UPDATE user_points SET total_points = total_points + ?, updated_at = ? WHERE user_id = ?`)
      .bind(reward, stamp, userId)
      .run()
  }

  return unlocked.map((a) => ({
    slug: a.slug,
    name: a.name,
    description: a.description,
    icon: a.icon,
    points_reward: a.points_reward,
  }))
}

async function countNoHintSolves(db: D1Database, userId: string) {
  const row = await db
    .prepare(
      `SELECT COUNT(*) AS n FROM user_challenge_attempts
       WHERE user_id = ? AND is_correct = 1 AND hints_used = 0`,
    )
    .bind(userId)
    .first<{ n: number }>()
  return row?.n ?? 0
}

async function countByCategory(db: D1Database, userId: string) {
  const rows = await db
    .prepare(
      `SELECT cat.slug AS slug, COUNT(*) AS n
       FROM user_challenge_attempts at
       JOIN challenges c ON c.id = at.challenge_id
       JOIN challenge_categories cat ON cat.id = c.category_id
       WHERE at.user_id = ? AND at.is_correct = 1
       GROUP BY cat.slug`,
    )
    .bind(userId)
    .all<{ slug: string; n: number }>()
  return new Map((rows.results ?? []).map((r) => [r.slug, r.n]))
}

async function countByDifficulty(db: D1Database, userId: string) {
  const rows = await db
    .prepare(
      `SELECT c.difficulty AS difficulty, COUNT(*) AS n
       FROM user_challenge_attempts at
       JOIN challenges c ON c.id = at.challenge_id
       WHERE at.user_id = ? AND at.is_correct = 1
       GROUP BY c.difficulty`,
    )
    .bind(userId)
    .all<{ difficulty: number; n: number }>()
  return new Map((rows.results ?? []).map((r) => [r.difficulty, r.n]))
}

// ---------------------------------------------------------------------------
// Progress, calendar, history, review
// ---------------------------------------------------------------------------

export async function getProgressSummary(db: D1Database, user: SessionUser) {
  const today = userToday(user.timezone)

  const [streak, points, credited, hintFree, byCategory, byDifficulty] = await Promise.all([
    readStreak(db, user.id),
    db.prepare(`SELECT total_points FROM user_points WHERE user_id = ?`).bind(user.id).first<{ total_points: number }>(),
    // Accuracy counts credited attempts only, so practice cannot inflate it.
    db
      .prepare(
        `SELECT COUNT(*) AS total, SUM(is_correct) AS correct
         FROM user_challenge_attempts
         WHERE user_id = ? AND counted_for_day IS NOT NULL`,
      )
      .bind(user.id)
      .first<{ total: number; correct: number | null }>(),
    countNoHintSolves(db, user.id),
    db
      .prepare(
        `SELECT cat.slug, cat.name, cat.icon,
                COUNT(*) AS attempted,
                SUM(at.is_correct) AS correct
         FROM user_challenge_attempts at
         JOIN challenges c ON c.id = at.challenge_id
         JOIN challenge_categories cat ON cat.id = c.category_id
         WHERE at.user_id = ?
         GROUP BY cat.slug, cat.name, cat.icon
         ORDER BY attempted DESC`,
      )
      .bind(user.id)
      .all<{ slug: string; name: string; icon: string; attempted: number; correct: number | null }>(),
    db
      .prepare(
        `SELECT c.difficulty, COUNT(*) AS attempted, SUM(at.is_correct) AS correct
         FROM user_challenge_attempts at
         JOIN challenges c ON c.id = at.challenge_id
         WHERE at.user_id = ?
         GROUP BY c.difficulty
         ORDER BY c.difficulty`,
      )
      .bind(user.id)
      .all<{ difficulty: number; attempted: number; correct: number | null }>(),
  ])

  const completedToday = await db
    .prepare(`SELECT 1 AS hit FROM user_challenge_attempts WHERE user_id = ? AND counted_for_day = ? LIMIT 1`)
    .bind(user.id, today)
    .first<{ hit: number }>()

  const total = credited?.total ?? 0
  const correct = credited?.correct ?? 0

  return {
    level: user.selected_level,
    timezone: user.timezone,
    total_points: points?.total_points ?? 0,
    current_streak: streak.current_streak,
    longest_streak: streak.longest_streak,
    streak_freezes: streak.streak_freezes,
    total_completed: streak.total_completed,
    last_completed: streak.last_completed_date,
    today,
    completed_today: Boolean(completedToday),
    accuracy: total > 0 ? Math.round((100 * correct) / total) : 0,
    correct_count: correct,
    hint_free_count: hintFree,
    by_category: (byCategory.results ?? []).map((r) => ({
      slug: r.slug,
      name: r.name,
      icon: r.icon,
      attempted: r.attempted,
      correct: r.correct ?? 0,
    })),
    by_difficulty: (byDifficulty.results ?? []).map((r) => ({
      difficulty: r.difficulty,
      attempted: r.attempted,
      correct: r.correct ?? 0,
    })),
  }
}

export async function getStreakCalendar(db: D1Database, user: SessionUser, days: number) {
  const today = userToday(user.timezone)
  const span = Math.min(Math.max(Math.trunc(days) || 35, 1), 400)
  const dates = dateRange(today, span)

  const rows = await db
    .prepare(
      `SELECT counted_for_day, is_correct
       FROM user_challenge_attempts
       WHERE user_id = ? AND counted_for_day IS NOT NULL AND counted_for_day >= ?`,
    )
    .bind(user.id, dates[0])
    .all<{ counted_for_day: string; is_correct: number }>()

  const byDate = new Map((rows.results ?? []).map((r) => [r.counted_for_day, r]))

  return dates.map((date) => {
    const hit = byDate.get(date)
    return {
      date,
      completed: Boolean(hit),
      is_correct: hit ? Boolean(hit.is_correct) : null,
      is_today: date === today,
    }
  })
}

export async function getChallengeHistory(
  db: D1Database,
  user: SessionUser,
  limit: number,
  offset: number,
) {
  const today = userToday(user.timezone)
  const take = Math.min(Math.max(Math.trunc(limit) || 30, 1), 100)
  const skip = Math.max(Math.trunc(offset) || 0, 0)

  const rows = await db
    .prepare(
      `SELECT c.id, c.title, c.description, c.difficulty, c.challenge_type,
              c.points, c.estimated_seconds, c.scheduled_date,
              cat.slug AS category_slug, cat.name AS category_name, cat.icon AS category_icon,
              best.is_correct      AS my_is_correct,
              best.points_earned   AS my_points,
              best.hints_used      AS my_hints_used,
              best.completed_at    AS my_completed_at,
              best.counted_for_day AS my_counted_for_day
       FROM challenges c
       JOIN challenge_categories cat ON cat.id = c.category_id
       LEFT JOIN (
         SELECT a.* FROM user_challenge_attempts a
         WHERE a.user_id = ?1
           AND a.id = (
             SELECT b.id FROM user_challenge_attempts b
             WHERE b.user_id = ?1 AND b.challenge_id = a.challenge_id
             ORDER BY (b.counted_for_day IS NULL), b.counted_for_day DESC, b.completed_at DESC
             LIMIT 1
           )
       ) best ON best.challenge_id = c.id
       WHERE c.status = 'published'
         AND c.scheduled_date IS NOT NULL
         AND c.scheduled_date <= ?2
       ORDER BY c.scheduled_date DESC
       LIMIT ?3 OFFSET ?4`,
    )
    .bind(user.id, today, take, skip)
    .all<Record<string, unknown>>()

  return (rows.results ?? []).map((r) => ({
    id: r.id as string,
    title: r.title as string,
    description: r.description as string,
    difficulty: r.difficulty as number,
    challenge_type: r.challenge_type as string,
    points: r.points as number,
    estimated_seconds: r.estimated_seconds as number,
    scheduled_date: r.scheduled_date as string,
    category_slug: r.category_slug as string,
    category_name: r.category_name as string,
    category_icon: r.category_icon as string,
    attempted: r.my_completed_at !== null && r.my_completed_at !== undefined,
    my_is_correct: r.my_is_correct === null || r.my_is_correct === undefined ? null : Boolean(r.my_is_correct),
    my_points: (r.my_points as number | null) ?? null,
    my_hints_used: (r.my_hints_used as number | null) ?? null,
    my_completed_at: (r.my_completed_at as string | null) ?? null,
    counted_for_streak: r.my_counted_for_day !== null && r.my_counted_for_day !== undefined,
  }))
}

/** The answer and reasoning for a challenge the user has already attempted. */
export async function getChallengeReview(db: D1Database, user: SessionUser, challengeId: string) {
  const today = userToday(user.timezone)

  const challenge = await db
    .prepare(
      `SELECT c.explanation, c.hints, a.answer_data
       FROM challenges c
       JOIN challenge_answers a ON a.challenge_id = c.id
       WHERE c.id = ? AND c.status = 'published' AND c.scheduled_date <= ?`,
    )
    .bind(challengeId, today)
    .first<{ explanation: string; hints: string; answer_data: string }>()

  if (!challenge) throw new HttpError(404, 'Challenge not available')

  const attempted = await db
    .prepare(
      `SELECT 1 AS hit FROM user_challenge_attempts
       WHERE user_id = ? AND challenge_id = ? LIMIT 1`,
    )
    .bind(user.id, challengeId)
    .first<{ hit: number }>()

  // Without this check, anyone could read any released challenge's answer.
  if (!attempted) throw new HttpError(404, 'Not attempted yet')

  return {
    explanation: parseJson<Record<string, unknown>>(challenge.explanation, {}),
    hints: parseJson<unknown[]>(challenge.hints, []),
    correct_answer: parseJson<Record<string, unknown>>(challenge.answer_data, {}),
  }
}

/** A single released challenge, for practice. Never includes the answer. */
export async function getChallengeById(db: D1Database, user: SessionUser, challengeId: string) {
  const today = userToday(user.timezone)

  const row = await db
    .prepare(
      `SELECT ${CHALLENGE_COLUMNS}
       FROM challenges c
       JOIN challenge_categories cat ON cat.id = c.category_id
       WHERE c.id = ? AND c.status = 'published'
         AND c.scheduled_date IS NOT NULL AND c.scheduled_date <= ?`,
    )
    .bind(challengeId, today)
    .first<ChallengeRow>()

  if (!row) throw new HttpError(404, 'Challenge not available')
  return toPublicChallenge(row)
}

// ---------------------------------------------------------------------------

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message)
  }
}

function isUniqueViolation(err: unknown): boolean {
  const message = err instanceof Error ? err.message : String(err)
  return /UNIQUE constraint failed/i.test(message)
}
