-- =============================================================================
-- Synapse on Cloudflare D1
-- 0001  core schema
-- =============================================================================
-- Differences from the Postgres design this replaces:
--   * There is no row-level security in SQLite. The Worker is the only client
--     with a database binding, so every read is scoped to the caller there.
--     No query in the API layer is ever built from client-supplied column or
--     table names, and every user-scoped statement binds the session's user id.
--   * Correct answers live in their own table. Nothing in the API selects from
--     it except the submission and review paths, and both run after an attempt
--     exists.
--   * Daily credit is still guaranteed by a partial unique index, exactly as
--     before — SQLite supports those.
-- =============================================================================

PRAGMA foreign_keys = ON;

-- ---------------------------------------------------------------------------
-- users  (identity and profile in one table, since we own auth now)
-- ---------------------------------------------------------------------------
CREATE TABLE users (
  id             TEXT PRIMARY KEY,
  email          TEXT NOT NULL,
  email_lower    TEXT NOT NULL UNIQUE,
  password_hash  TEXT NOT NULL,
  name           TEXT NOT NULL DEFAULT '',
  selected_level INTEGER NOT NULL DEFAULT 1 CHECK (selected_level BETWEEN 1 AND 5),
  timezone       TEXT NOT NULL DEFAULT 'UTC',
  age_group      TEXT,
  occupation     TEXT,
  is_admin       INTEGER NOT NULL DEFAULT 0 CHECK (is_admin IN (0, 1)),
  onboarded_at   TEXT,
  created_at     TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at     TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ---------------------------------------------------------------------------
-- sessions  (server-side so a sign-out genuinely revokes)
-- ---------------------------------------------------------------------------
CREATE TABLE sessions (
  -- SHA-256 of the opaque token. The token itself is never stored, so a leaked
  -- database cannot be used to impersonate anyone.
  token_hash   TEXT PRIMARY KEY,
  user_id      TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  created_at   TEXT NOT NULL DEFAULT (datetime('now')),
  expires_at   TEXT NOT NULL,
  last_seen_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX sessions_by_user ON sessions (user_id);
CREATE INDEX sessions_expiry ON sessions (expires_at);

-- ---------------------------------------------------------------------------
-- challenge categories
-- ---------------------------------------------------------------------------
CREATE TABLE challenge_categories (
  id          TEXT PRIMARY KEY,
  slug        TEXT NOT NULL UNIQUE,
  name        TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  icon        TEXT NOT NULL DEFAULT 'brain',
  sort_order  INTEGER NOT NULL DEFAULT 0
);

-- ---------------------------------------------------------------------------
-- challenges
-- ---------------------------------------------------------------------------
CREATE TABLE challenges (
  id                TEXT PRIMARY KEY,
  title             TEXT NOT NULL,
  description       TEXT NOT NULL DEFAULT '',
  category_id       TEXT NOT NULL REFERENCES challenge_categories (id),
  difficulty        INTEGER NOT NULL CHECK (difficulty BETWEEN 1 AND 5),
  challenge_type    TEXT NOT NULL CHECK (challenge_type IN (
                      'mcq', 'numeric', 'text', 'sequence',
                      'sudoku', 'water_sort', 'matchstick',
                      'grid_fill', 'ordering', 'memory', 'visual_mcq'
                    )),
  instructions      TEXT NOT NULL DEFAULT '',
  -- JSON. The renderer payload, never containing the answer.
  question_data     TEXT NOT NULL DEFAULT '{}',
  -- JSON array of { "text": "..." }, revealed one at a time by the API.
  hints             TEXT NOT NULL DEFAULT '[]',
  -- JSON { summary, approach, steps[], common_mistake, tip, takeaway }
  explanation       TEXT NOT NULL DEFAULT '{}',
  points            INTEGER NOT NULL DEFAULT 50 CHECK (points > 0),
  estimated_seconds INTEGER NOT NULL DEFAULT 180 CHECK (estimated_seconds > 0),
  scheduled_date    TEXT,
  status            TEXT NOT NULL DEFAULT 'draft'
                      CHECK (status IN ('draft', 'scheduled', 'published', 'archived')),
  created_by        TEXT REFERENCES users (id) ON DELETE SET NULL,
  created_at        TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at        TEXT NOT NULL DEFAULT (datetime('now'))
);

-- One live challenge per level per calendar day.
CREATE UNIQUE INDEX challenges_one_per_day_per_level
  ON challenges (scheduled_date, difficulty)
  WHERE status IN ('scheduled', 'published');

CREATE INDEX challenges_schedule_lookup
  ON challenges (difficulty, scheduled_date DESC)
  WHERE status = 'published';

CREATE INDEX challenges_category ON challenges (category_id);

-- ---------------------------------------------------------------------------
-- answers  (its own table; no read path reaches it before an attempt exists)
-- ---------------------------------------------------------------------------
CREATE TABLE challenge_answers (
  challenge_id TEXT PRIMARY KEY REFERENCES challenges (id) ON DELETE CASCADE,
  answer_data  TEXT NOT NULL,
  validator    TEXT NOT NULL DEFAULT 'exact' CHECK (validator IN (
                 'exact', 'numeric', 'text_normalized', 'set_equal',
                 'grid_equal', 'sudoku_solution', 'water_sort_solved'
               )),
  updated_at   TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ---------------------------------------------------------------------------
-- attempts
-- ---------------------------------------------------------------------------
CREATE TABLE user_challenge_attempts (
  id                 TEXT PRIMARY KEY,
  user_id            TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  challenge_id       TEXT NOT NULL REFERENCES challenges (id) ON DELETE CASCADE,
  submitted_answer   TEXT NOT NULL DEFAULT '{}',
  is_correct         INTEGER NOT NULL CHECK (is_correct IN (0, 1)),
  hints_used         INTEGER NOT NULL DEFAULT 0 CHECK (hints_used >= 0),
  points_earned      INTEGER NOT NULL DEFAULT 0,
  time_spent_seconds INTEGER NOT NULL DEFAULT 0 CHECK (time_spent_seconds >= 0),
  -- The user-local date this attempt earned credit for, or NULL for practice.
  counted_for_day    TEXT,
  completed_at       TEXT NOT NULL DEFAULT (datetime('now'))
);

-- The hard guarantee behind "one daily credit per user per day".
CREATE UNIQUE INDEX attempts_one_credit_per_user_per_day
  ON user_challenge_attempts (user_id, counted_for_day)
  WHERE counted_for_day IS NOT NULL;

CREATE INDEX attempts_by_user ON user_challenge_attempts (user_id, completed_at DESC);
CREATE INDEX attempts_by_user_challenge ON user_challenge_attempts (user_id, challenge_id);

-- ---------------------------------------------------------------------------
-- streaks
-- ---------------------------------------------------------------------------
CREATE TABLE user_streaks (
  user_id             TEXT PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
  current_streak      INTEGER NOT NULL DEFAULT 0 CHECK (current_streak >= 0),
  longest_streak      INTEGER NOT NULL DEFAULT 0 CHECK (longest_streak >= 0),
  last_completed_date TEXT,
  streak_freezes      INTEGER NOT NULL DEFAULT 1 CHECK (streak_freezes >= 0),
  total_completed     INTEGER NOT NULL DEFAULT 0 CHECK (total_completed >= 0),
  updated_at          TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ---------------------------------------------------------------------------
-- points
-- ---------------------------------------------------------------------------
CREATE TABLE user_points (
  user_id      TEXT PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
  total_points INTEGER NOT NULL DEFAULT 0 CHECK (total_points >= 0),
  updated_at   TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ---------------------------------------------------------------------------
-- achievements
-- ---------------------------------------------------------------------------
CREATE TABLE achievements (
  id              TEXT PRIMARY KEY,
  slug            TEXT NOT NULL UNIQUE,
  name            TEXT NOT NULL,
  description     TEXT NOT NULL,
  icon            TEXT NOT NULL DEFAULT 'award',
  milestone_type  TEXT NOT NULL CHECK (milestone_type IN (
                    'challenges_completed', 'streak_days', 'category_completed',
                    'difficulty_completed', 'no_hint_solves', 'points_total'
                  )),
  milestone_value INTEGER NOT NULL CHECK (milestone_value > 0),
  category_slug   TEXT,
  difficulty      INTEGER CHECK (difficulty BETWEEN 1 AND 5),
  points_reward   INTEGER NOT NULL DEFAULT 0 CHECK (points_reward >= 0),
  sort_order      INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE user_achievements (
  user_id        TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  achievement_id TEXT NOT NULL REFERENCES achievements (id) ON DELETE CASCADE,
  unlocked_at    TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (user_id, achievement_id)
);

CREATE INDEX user_achievements_by_user ON user_achievements (user_id, unlocked_at DESC);
