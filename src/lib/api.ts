import type {
  Achievement,
  CalendarDay,
  Challenge,
  DailyChallengeResponse,
  Difficulty,
  Explanation,
  HistoryEntry,
  Profile,
  ProgressSummary,
  SubmitResult,
  SubmittedAnswer,
  UserAchievement,
} from '@/types/domain'

/**
 * The client half of the Synapse API.
 *
 * Every rule that matters — correctness, points, streaks, what is released —
 * is decided by the Worker. Nothing here computes any of it; this module only
 * moves JSON. The session travels as an httpOnly cookie, so no token is
 * readable by scripts on the page.
 */

const BASE = '/api'

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response
  try {
    res = await fetch(BASE + path, {
      ...init,
      credentials: 'same-origin',
      headers: {
        ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
        ...init?.headers,
      },
    })
  } catch {
    throw new ApiError(0, 'Could not reach the server. Check your connection.')
  }

  const text = await res.text()
  const payload = text ? safeParse(text) : null

  if (!res.ok) {
    const message =
      (payload as { error?: string } | null)?.error ??
      `Request failed (${res.status})`
    throw new ApiError(res.status, message)
  }

  return payload as T
}

function safeParse(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

const post = <T>(path: string, body?: unknown) =>
  request<T>(path, { method: 'POST', body: body === undefined ? undefined : JSON.stringify(body) })

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------

export function signUp(args: {
  name: string
  email: string
  password: string
  ageGroup?: string
  occupation?: string
  timezone: string
}) {
  return post<{ user: Profile }>('/auth/signup', {
    name: args.name,
    email: args.email,
    password: args.password,
    age_group: args.ageGroup || null,
    occupation: args.occupation || null,
    timezone: args.timezone,
  })
}

export function signIn(email: string, password: string) {
  return post<{ user: Profile }>('/auth/signin', { email, password })
}

export function signOut() {
  return post<{ ok: boolean }>('/auth/signout')
}

/** Resolves the current session, or null when signed out. */
export async function fetchMe(): Promise<Profile | null> {
  try {
    const { user } = await request<{ user: Profile }>('/auth/me')
    return user
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) return null
    throw err
  }
}

// ---------------------------------------------------------------------------
// Profile
// ---------------------------------------------------------------------------

export interface ProfilePatch {
  name?: string
  selected_level?: Difficulty
  timezone?: string
  age_group?: string | null
  occupation?: string | null
  onboarded?: boolean
}

export async function updateProfile(patch: ProfilePatch): Promise<Profile> {
  const { user } = await request<{ user: Profile }>('/profile', {
    method: 'PATCH',
    body: JSON.stringify(patch),
  })
  return user
}

/** Records that the user has been shown a game's introduction. */
export function markTutorialSeen(slug: string) {
  return post<{ seen_tutorials: string[] }>(`/tutorials/${encodeURIComponent(slug)}/seen`)
}

export function completeOnboarding(level: Difficulty, timezone: string) {
  return updateProfile({ selected_level: level, timezone, onboarded: true })
}

// ---------------------------------------------------------------------------
// Challenges
// ---------------------------------------------------------------------------

export function getDailyChallenge() {
  return request<DailyChallengeResponse>('/challenges/daily')
}

export function getChallengeById(id: string) {
  return request<Challenge>(`/challenges/${encodeURIComponent(id)}`)
}

export function getHint(challengeId: string, index: number) {
  return request<{ index: number; total: number; hint: { text: string } }>(
    `/challenges/${encodeURIComponent(challengeId)}/hint?index=${index}`,
  )
}

export function submitAttempt(args: {
  challengeId: string
  answer: SubmittedAnswer
  hintsUsed: number
  timeSpentSeconds: number
}) {
  return post<SubmitResult>(`/challenges/${encodeURIComponent(args.challengeId)}/submit`, {
    answer: args.answer,
    hints_used: args.hintsUsed,
    time_spent_seconds: args.timeSpentSeconds,
  })
}

export function getChallengeReview(challengeId: string) {
  return request<{
    explanation: Explanation
    hints: { text: string }[]
    correct_answer: Record<string, unknown>
  }>(`/challenges/${encodeURIComponent(challengeId)}/review`)
}

// ---------------------------------------------------------------------------
// Progress
// ---------------------------------------------------------------------------

export function getProgressSummary() {
  return request<ProgressSummary>('/progress')
}

export function getStreakCalendar(days = 35) {
  return request<CalendarDay[]>(`/progress/calendar?days=${days}`)
}

export function getChallengeHistory(limit = 30, offset = 0) {
  return request<HistoryEntry[]>(`/history?limit=${limit}&offset=${offset}`)
}

export function getAchievements() {
  return request<{ all: Achievement[]; mine: UserAchievement[] }>('/achievements')
}

// ---------------------------------------------------------------------------

/** The browser's IANA zone, stored on the profile so streaks use the right day. */
export function detectTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
  } catch {
    return 'UTC'
  }
}
