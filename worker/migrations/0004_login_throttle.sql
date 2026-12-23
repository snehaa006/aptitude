-- =============================================================================
-- 0004  failed sign-in throttling
-- =============================================================================
-- One row per failed attempt, pruned opportunistically. Enough to slow a
-- password-guessing run without needing durable rate-limit infrastructure.
-- =============================================================================

CREATE TABLE login_attempts (
  id           TEXT PRIMARY KEY,
  email_lower  TEXT NOT NULL,
  attempted_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX login_attempts_lookup ON login_attempts (email_lower, attempted_at);
