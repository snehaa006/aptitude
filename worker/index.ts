/**
 * The Synapse API.
 *
 * The Worker is the only process holding a database binding, so it is also the
 * only place the product rules can be enforced — and they are all enforced
 * here, never in the browser:
 *
 *   * Answers and hint text are withheld until an attempt exists.
 *   * A challenge is invisible until its scheduled date arrives in the
 *     caller's own timezone.
 *   * Daily credit is taken at most once per user per day.
 *   * Points, streaks and achievements are computed server-side only.
 *   * Admin-only routes check the flag on the session's user row.
 */

import { Hono } from 'hono'
import type { Context } from 'hono'
import { createMiddleware } from 'hono/factory'
import { getCookie, setCookie } from 'hono/cookie'
import {
  SESSION_COOKIE,
  SESSION_DAYS,
  createSessionToken,
  hashPassword,
  newId,
  nowSql,
  sessionExpiry,
  sha256Hex,
  validateCredentials,
  verifyPassword,
} from './auth'
import {
  HttpError,
  getChallengeById,
  getChallengeHistory,
  getChallengeReview,
  getDailyChallenge,
  getHint,
  getProgressSummary,
  getStreakCalendar,
  submitAttempt,
  type SessionUser,
} from './engine'
import { isValidTimezone } from './dates'

interface Env {
  DB: D1Database
  ASSETS: Fetcher
  SESSION_SECRET?: string
}

type Vars = { user: SessionUser }
type AppEnv = { Bindings: Env; Variables: Vars }
type Ctx = Context<AppEnv>

const MAX_FAILED_LOGINS = 10
const THROTTLE_MINUTES = 15

const app = new Hono<AppEnv>()

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function secret(env: Env): string {
  const value = env.SESSION_SECRET
  if (!value || value.length < 16) {
    // Refusing to run is the only safe option: without a pepper, stored
    // password hashes would be weaker than intended and silently so.
    throw new HttpError(500, 'SESSION_SECRET is not configured on this deployment')
  }
  return value
}

function isSecureRequest(url: string): boolean {
  return new URL(url).protocol === 'https:'
}

function publicUser(user: SessionUser) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    selected_level: user.selected_level,
    timezone: user.timezone,
    age_group: user.age_group,
    occupation: user.occupation,
    is_admin: Boolean(user.is_admin),
    onboarded_at: user.onboarded_at,
    seen_tutorials: parseTutorials(user.seen_tutorials),
  }
}

/** Stored as JSON text; a malformed value must not break sign-in. */
function parseTutorials(raw: string | null | undefined): string[] {
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.filter((v) => typeof v === 'string') : []
  } catch {
    return []
  }
}

/** Only real game types may be recorded, so the list cannot grow unbounded. */
const TUTORIAL_SLUGS = new Set([
  'sudoku', 'water_sort', 'sliding_puzzle', 'matchstick',
  'memory', 'ordering', 'grid_fill',
])

async function startSession(c: Ctx, userId: string) {
  const { token, tokenHash } = await createSessionToken()
  await c.env.DB.prepare(
    `INSERT INTO sessions (token_hash, user_id, created_at, expires_at, last_seen_at)
     VALUES (?, ?, ?, ?, ?)`,
  )
    .bind(tokenHash, userId, nowSql(), sessionExpiry(), nowSql())
    .run()

  setCookie(c, SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'Lax',
    secure: isSecureRequest(c.req.url),
    path: '/',
    maxAge: SESSION_DAYS * 86400,
  })
  return token
}

// ---------------------------------------------------------------------------
// Auth middleware
// ---------------------------------------------------------------------------

const requireAuth = createMiddleware<AppEnv>(async (c, next) => {
  const token = getCookie(c, SESSION_COOKIE)
  if (!token) return c.json({ error: 'Not signed in' }, 401)

  const tokenHash = await sha256Hex(token)
  const row = await c.env.DB.prepare(
    `SELECT u.id, u.email, u.name, u.selected_level, u.timezone, u.age_group,
            u.occupation, u.is_admin, u.onboarded_at, u.seen_tutorials, s.expires_at
     FROM sessions s
     JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = ?`,
  )
    .bind(tokenHash)
    .first<SessionUser & { expires_at: string }>()

  if (!row) return c.json({ error: 'Not signed in' }, 401)

  if (row.expires_at <= nowSql()) {
    await c.env.DB.prepare(`DELETE FROM sessions WHERE token_hash = ?`).bind(tokenHash).run()
    return c.json({ error: 'Session expired' }, 401)
  }

  c.set('user', row)
  await next()
})

// ---------------------------------------------------------------------------
// Auth routes
// ---------------------------------------------------------------------------

app.post('/api/auth/signup', async (c) => {
  const body = await c.req.json().catch(() => ({}))
  const { name, email, password, age_group, occupation, timezone } = body as Record<string, unknown>

  const problem = validateCredentials(email, password)
  if (problem) return c.json({ error: problem }, 400)
  if (typeof name !== 'string' || name.trim().length < 2) {
    return c.json({ error: 'Please enter your name.' }, 400)
  }

  const emailTrimmed = (email as string).trim()
  const emailLower = emailTrimmed.toLowerCase()

  const existing = await c.env.DB.prepare(`SELECT 1 AS hit FROM users WHERE email_lower = ?`)
    .bind(emailLower)
    .first<{ hit: number }>()
  if (existing) return c.json({ error: 'An account with that email already exists.' }, 409)

  const zone = typeof timezone === 'string' && isValidTimezone(timezone) ? timezone : 'UTC'
  const passwordHash = await hashPassword(password as string, secret(c.env))
  const userId = newId()
  const stamp = nowSql()

  await c.env.DB.batch([
    c.env.DB.prepare(
      `INSERT INTO users (id, email, email_lower, password_hash, name, timezone,
                          age_group, occupation, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).bind(
      userId,
      emailTrimmed,
      emailLower,
      passwordHash,
      name.trim(),
      zone,
      typeof age_group === 'string' && age_group ? age_group : null,
      typeof occupation === 'string' && occupation ? occupation : null,
      stamp,
      stamp,
    ),
    c.env.DB.prepare(`INSERT INTO user_streaks (user_id, updated_at) VALUES (?, ?)`).bind(userId, stamp),
    c.env.DB.prepare(`INSERT INTO user_points (user_id, updated_at) VALUES (?, ?)`).bind(userId, stamp),
  ])

  await startSession(c, userId)

  const user = await c.env.DB.prepare(
    `SELECT id, email, name, selected_level, timezone, age_group, occupation,
            is_admin, onboarded_at, seen_tutorials
     FROM users WHERE id = ?`,
  )
    .bind(userId)
    .first<SessionUser>()

  return c.json({ user: publicUser(user!) }, 201)
})

app.post('/api/auth/signin', async (c) => {
  const body = await c.req.json().catch(() => ({}))
  const { email, password } = body as Record<string, unknown>

  const problem = validateCredentials(email, password)
  if (problem) return c.json({ error: 'Those details do not match an account.' }, 401)

  const emailLower = (email as string).trim().toLowerCase()

  // Throttle guessing. Counted per email, over a short rolling window.
  const recent = await c.env.DB.prepare(
    `SELECT COUNT(*) AS n FROM login_attempts
     WHERE email_lower = ? AND attempted_at > datetime('now', ?)`,
  )
    .bind(emailLower, `-${THROTTLE_MINUTES} minutes`)
    .first<{ n: number }>()

  if ((recent?.n ?? 0) >= MAX_FAILED_LOGINS) {
    return c.json(
      { error: `Too many attempts. Try again in ${THROTTLE_MINUTES} minutes.` },
      429,
    )
  }

  const user = await c.env.DB.prepare(
    `SELECT id, email, name, selected_level, timezone, age_group, occupation,
            is_admin, onboarded_at, seen_tutorials, password_hash
     FROM users WHERE email_lower = ?`,
  )
    .bind(emailLower)
    .first<SessionUser & { password_hash: string }>()

  const ok = user ? await verifyPassword(password as string, user.password_hash, secret(c.env)) : false

  if (!ok) {
    await c.env.DB.prepare(
      `INSERT INTO login_attempts (id, email_lower, attempted_at) VALUES (?, ?, ?)`,
    )
      .bind(newId(), emailLower, nowSql())
      .run()
    // Same message whether the account exists or the password was wrong.
    return c.json({ error: 'Those details do not match an account.' }, 401)
  }

  await c.env.DB.prepare(`DELETE FROM login_attempts WHERE email_lower = ?`).bind(emailLower).run()
  await startSession(c, user!.id)

  return c.json({ user: publicUser(user!) })
})

app.post('/api/auth/signout', async (c) => {
  const token = getCookie(c, SESSION_COOKIE)
  if (token) {
    await c.env.DB.prepare(`DELETE FROM sessions WHERE token_hash = ?`)
      .bind(await sha256Hex(token))
      .run()
  }
  setCookie(c, SESSION_COOKIE, '', {
    httpOnly: true,
    sameSite: 'Lax',
    secure: isSecureRequest(c.req.url),
    path: '/',
    maxAge: 0,
  })
  return c.json({ ok: true })
})

app.get('/api/auth/me', requireAuth, (c) => c.json({ user: publicUser(c.get('user')) }))

// ---------------------------------------------------------------------------
// Profile
// ---------------------------------------------------------------------------

app.patch('/api/profile', requireAuth, async (c) => {
  const user = c.get('user')
  const body = (await c.req.json().catch(() => ({}))) as Record<string, unknown>

  const sets: string[] = []
  const values: unknown[] = []

  if (typeof body.name === 'string' && body.name.trim().length >= 2) {
    sets.push('name = ?')
    values.push(body.name.trim())
  }
  if (typeof body.selected_level === 'number' && body.selected_level >= 1 && body.selected_level <= 5) {
    sets.push('selected_level = ?')
    values.push(Math.trunc(body.selected_level))
  }
  if (typeof body.timezone === 'string' && isValidTimezone(body.timezone)) {
    sets.push('timezone = ?')
    values.push(body.timezone)
  }
  if ('age_group' in body) {
    sets.push('age_group = ?')
    values.push(typeof body.age_group === 'string' && body.age_group ? body.age_group : null)
  }
  if ('occupation' in body) {
    sets.push('occupation = ?')
    values.push(typeof body.occupation === 'string' && body.occupation ? body.occupation : null)
  }
  if (body.onboarded === true) {
    sets.push('onboarded_at = ?')
    values.push(nowSql())
  }

  // is_admin is deliberately absent: a user cannot promote themselves, which
  // is the same guarantee the Postgres column grant used to provide.
  if (sets.length === 0) return c.json({ error: 'Nothing to update.' }, 400)

  sets.push('updated_at = ?')
  values.push(nowSql(), user.id)

  await c.env.DB.prepare(`UPDATE users SET ${sets.join(', ')} WHERE id = ?`)
    .bind(...values)
    .run()

  const updated = await c.env.DB.prepare(
    `SELECT id, email, name, selected_level, timezone, age_group, occupation,
            is_admin, onboarded_at, seen_tutorials
     FROM users WHERE id = ?`,
  )
    .bind(user.id)
    .first<SessionUser>()

  return c.json({ user: publicUser(updated!) })
})

// ---------------------------------------------------------------------------
// Challenges
// ---------------------------------------------------------------------------

app.get('/api/challenges/daily', requireAuth, async (c) =>
  c.json(await getDailyChallenge(c.env.DB, c.get('user'))),
)

app.get('/api/challenges/:id', requireAuth, async (c) =>
  c.json(await getChallengeById(c.env.DB, c.get('user'), c.req.param('id'))),
)

app.get('/api/challenges/:id/hint', requireAuth, async (c) => {
  const index = Number(c.req.query('index') ?? '0')
  return c.json(await getHint(c.env.DB, c.get('user'), c.req.param('id'), index))
})

app.get('/api/challenges/:id/review', requireAuth, async (c) =>
  c.json(await getChallengeReview(c.env.DB, c.get('user'), c.req.param('id'))),
)

app.post('/api/challenges/:id/submit', requireAuth, async (c) => {
  const body = (await c.req.json().catch(() => ({}))) as Record<string, unknown>
  return c.json(
    await submitAttempt(c.env.DB, c.get('user'), {
      challengeId: c.req.param('id'),
      answer: body.answer ?? null,
      hintsUsed: Number(body.hints_used ?? 0),
      timeSpentSeconds: Number(body.time_spent_seconds ?? 0),
    }),
  )
})

// ---------------------------------------------------------------------------
// Tutorials
// ---------------------------------------------------------------------------

app.post('/api/tutorials/:slug/seen', requireAuth, async (c) => {
  const slug = c.req.param('slug')
  if (!TUTORIAL_SLUGS.has(slug)) return c.json({ error: 'Unknown tutorial' }, 400)

  const user = c.get('user')
  const seen = parseTutorials(user.seen_tutorials)
  if (!seen.includes(slug)) seen.push(slug)

  await c.env.DB.prepare(`UPDATE users SET seen_tutorials = ?, updated_at = ? WHERE id = ?`)
    .bind(JSON.stringify(seen), nowSql(), user.id)
    .run()

  return c.json({ seen_tutorials: seen })
})

// ---------------------------------------------------------------------------
// Progress
// ---------------------------------------------------------------------------

app.get('/api/progress', requireAuth, async (c) =>
  c.json(await getProgressSummary(c.env.DB, c.get('user'))),
)

app.get('/api/progress/calendar', requireAuth, async (c) =>
  c.json(await getStreakCalendar(c.env.DB, c.get('user'), Number(c.req.query('days') ?? '35'))),
)

app.get('/api/history', requireAuth, async (c) =>
  c.json(
    await getChallengeHistory(
      c.env.DB,
      c.get('user'),
      Number(c.req.query('limit') ?? '30'),
      Number(c.req.query('offset') ?? '0'),
    ),
  ),
)

app.get('/api/achievements', requireAuth, async (c) => {
  const [all, mine] = await Promise.all([
    c.env.DB.prepare(`SELECT * FROM achievements ORDER BY sort_order`).all(),
    c.env.DB.prepare(
      `SELECT achievement_id, unlocked_at FROM user_achievements WHERE user_id = ?`,
    )
      .bind(c.get('user').id)
      .all(),
  ])
  return c.json({ all: all.results ?? [], mine: mine.results ?? [] })
})

// ---------------------------------------------------------------------------

app.onError((err, c) => {
  if (err instanceof HttpError) {
    return c.json({ error: err.message }, err.status as 400)
  }
  console.error('Unhandled API error', err)
  return c.json({ error: 'Something went wrong.' }, 500)
})

app.all('/api/*', (c) => c.json({ error: 'Not found' }, 404))

// Anything that is not /api/* is the single-page app.
app.all('*', (c) => c.env.ASSETS.fetch(c.req.raw))

export default app
