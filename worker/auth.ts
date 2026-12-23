/**
 * Authentication. Synapse owns this outright now, so the rules are explicit:
 *
 *   * Passwords are peppered with SESSION_SECRET, then stretched with
 *     PBKDF2-HMAC-SHA256. The pepper lives in Worker secrets, not the
 *     database, so a leaked D1 snapshot cannot be attacked offline.
 *   * Sessions are opaque random tokens. Only their SHA-256 is stored, so the
 *     same snapshot yields nothing that can impersonate a user.
 *   * Sessions are revocable — signing out deletes the row, not just the cookie.
 */

export const SESSION_COOKIE = 'synapse_session'
export const SESSION_DAYS = 30

/** OWASP suggests far more, but a Worker has a CPU budget. Tunable per env. */
const DEFAULT_ITERATIONS = 100_000
const SALT_BYTES = 16
const KEY_BYTES = 32

const encoder = new TextEncoder()

function toBase64(bytes: Uint8Array): string {
  let binary = ''
  for (const b of bytes) binary += String.fromCharCode(b)
  return btoa(binary)
}

function fromBase64(value: string): Uint8Array {
  const binary = atob(value)
  const out = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i)
  return out
}

function randomBytes(n: number): Uint8Array {
  const out = new Uint8Array(n)
  crypto.getRandomValues(out)
  return out
}

/** HMAC the password with the server pepper before stretching it. */
async function pepper(password: string, secret: string): Promise<ArrayBuffer> {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  return crypto.subtle.sign('HMAC', key, encoder.encode(password))
}

async function derive(
  password: string,
  secret: string,
  salt: Uint8Array,
  iterations: number,
): Promise<Uint8Array> {
  const peppered = await pepper(password, secret)
  const key = await crypto.subtle.importKey('raw', peppered, 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: salt as BufferSource, iterations },
    key,
    KEY_BYTES * 8,
  )
  return new Uint8Array(bits)
}

export async function hashPassword(
  password: string,
  secret: string,
  iterations = DEFAULT_ITERATIONS,
): Promise<string> {
  const salt = randomBytes(SALT_BYTES)
  const hash = await derive(password, secret, salt, iterations)
  return ['pbkdf2', iterations, toBase64(salt), toBase64(hash)].join('$')
}

export async function verifyPassword(
  password: string,
  stored: string,
  secret: string,
): Promise<boolean> {
  const parts = stored.split('$')
  if (parts.length !== 4 || parts[0] !== 'pbkdf2') return false

  const iterations = Number(parts[1])
  if (!Number.isInteger(iterations) || iterations < 1000 || iterations > 1000000) return false

  let salt: Uint8Array
  let expected: Uint8Array
  try {
    salt = fromBase64(parts[2])
    expected = fromBase64(parts[3])
  } catch {
    return false
  }

  const actual = await derive(password, secret, salt, iterations)
  return timingSafeEqual(actual, expected)
}

function timingSafeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false
  // Workers expose a native constant-time compare; fall back to a manual one.
  const subtle = crypto.subtle as unknown as {
    timingSafeEqual?: (x: ArrayBufferView, y: ArrayBufferView) => boolean
  }
  if (typeof subtle.timingSafeEqual === 'function') {
    return subtle.timingSafeEqual(a, b)
  }
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i]
  return diff === 0
}

/** A fresh opaque session token and the hash to store alongside it. */
export async function createSessionToken(): Promise<{ token: string; tokenHash: string }> {
  const token = toBase64url(randomBytes(32))
  return { token, tokenHash: await sha256Hex(token) }
}

export async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(value))
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

function toBase64url(bytes: Uint8Array): string {
  return toBase64(bytes).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')
}

export function newId(): string {
  return crypto.randomUUID()
}

/** D1 stores timestamps as 'YYYY-MM-DD HH:MM:SS', matching datetime('now'). */
export function toSqlTimestamp(instant: Date): string {
  return instant.toISOString().replace('T', ' ').slice(0, 19)
}

export function sessionExpiry(now = new Date()): string {
  return toSqlTimestamp(new Date(now.getTime() + SESSION_DAYS * 86400000))
}

export function nowSql(now = new Date()): string {
  return toSqlTimestamp(now)
}

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/

/** Shape checks shared by sign-up and sign-in. */
export function validateCredentials(email: unknown, password: unknown): string | null {
  if (typeof email !== 'string' || !EMAIL_RE.test(email.trim())) {
    return 'Please enter a valid email address.'
  }
  if (typeof password !== 'string' || password.length < 8) {
    return 'Use at least 8 characters.'
  }
  if (password.length > 200) {
    return 'That password is too long.'
  }
  return null
}
