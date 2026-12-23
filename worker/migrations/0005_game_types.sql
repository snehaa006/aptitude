-- =============================================================================
-- 0005  interactive game types and beginner tutorials
-- =============================================================================
-- Two CHECK constraints need widening, and SQLite cannot alter a constraint in
-- place. The tables are therefore rebuilt.
--
-- `challenges` is referenced by `challenge_answers` and `user_challenge_attempts`,
-- both ON DELETE CASCADE, so dropping it would take real user history with it.
-- The child rows are copied aside first and restored afterwards, which keeps the
-- rebuild non-destructive regardless of how foreign keys are enforced.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Tutorials: which games a user has already been introduced to. A JSON array
-- of slugs, so a new game needs no schema change.
-- ---------------------------------------------------------------------------
ALTER TABLE users ADD COLUMN seen_tutorials TEXT NOT NULL DEFAULT '[]';

-- ---------------------------------------------------------------------------
-- Stash the children.
-- ---------------------------------------------------------------------------
CREATE TABLE _answers_backup AS SELECT * FROM challenge_answers;
CREATE TABLE _attempts_backup AS SELECT * FROM user_challenge_attempts;

DROP TABLE challenge_answers;
DROP TABLE user_challenge_attempts;

-- ---------------------------------------------------------------------------
-- Rebuild `challenges` with `sliding_puzzle` added.
-- ---------------------------------------------------------------------------
CREATE TABLE challenges_new (
  id                TEXT PRIMARY KEY,
  title             TEXT NOT NULL,
  description       TEXT NOT NULL DEFAULT '',
  category_id       TEXT NOT NULL REFERENCES challenge_categories (id),
  difficulty        INTEGER NOT NULL CHECK (difficulty BETWEEN 1 AND 5),
  challenge_type    TEXT NOT NULL CHECK (challenge_type IN (
                      'mcq', 'numeric', 'text', 'sequence',
                      'sudoku', 'water_sort', 'matchstick', 'sliding_puzzle',
                      'grid_fill', 'ordering', 'memory', 'visual_mcq'
                    )),
  instructions      TEXT NOT NULL DEFAULT '',
  question_data     TEXT NOT NULL DEFAULT '{}',
  hints             TEXT NOT NULL DEFAULT '[]',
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

INSERT INTO challenges_new
  SELECT id, title, description, category_id, difficulty, challenge_type,
         instructions, question_data, hints, explanation, points,
         estimated_seconds, scheduled_date, status, created_by,
         created_at, updated_at
  FROM challenges;

DROP TABLE challenges;
ALTER TABLE challenges_new RENAME TO challenges;

CREATE UNIQUE INDEX challenges_one_per_day_per_level
  ON challenges (scheduled_date, difficulty)
  WHERE status IN ('scheduled', 'published');

CREATE INDEX challenges_schedule_lookup
  ON challenges (difficulty, scheduled_date DESC)
  WHERE status = 'published';

CREATE INDEX challenges_category ON challenges (category_id);

-- ---------------------------------------------------------------------------
-- Rebuild the children, with `matchstick_equation` and `sliding_solved` added.
-- ---------------------------------------------------------------------------
CREATE TABLE challenge_answers (
  challenge_id TEXT PRIMARY KEY REFERENCES challenges (id) ON DELETE CASCADE,
  answer_data  TEXT NOT NULL,
  validator    TEXT NOT NULL DEFAULT 'exact' CHECK (validator IN (
                 'exact', 'numeric', 'text_normalized', 'set_equal',
                 'grid_equal', 'sudoku_solution', 'water_sort_solved',
                 'matchstick_equation', 'sliding_solved'
               )),
  updated_at   TEXT NOT NULL DEFAULT (datetime('now'))
);

INSERT INTO challenge_answers SELECT * FROM _answers_backup;
DROP TABLE _answers_backup;

CREATE TABLE user_challenge_attempts (
  id                 TEXT PRIMARY KEY,
  user_id            TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  challenge_id       TEXT NOT NULL REFERENCES challenges (id) ON DELETE CASCADE,
  submitted_answer   TEXT NOT NULL DEFAULT '{}',
  is_correct         INTEGER NOT NULL CHECK (is_correct IN (0, 1)),
  hints_used         INTEGER NOT NULL DEFAULT 0 CHECK (hints_used >= 0),
  points_earned      INTEGER NOT NULL DEFAULT 0,
  time_spent_seconds INTEGER NOT NULL DEFAULT 0 CHECK (time_spent_seconds >= 0),
  counted_for_day    TEXT,
  completed_at       TEXT NOT NULL DEFAULT (datetime('now'))
);

INSERT INTO user_challenge_attempts SELECT * FROM _attempts_backup;
DROP TABLE _attempts_backup;

CREATE UNIQUE INDEX attempts_one_credit_per_user_per_day
  ON user_challenge_attempts (user_id, counted_for_day)
  WHERE counted_for_day IS NOT NULL;

CREATE INDEX attempts_by_user ON user_challenge_attempts (user_id, completed_at DESC);
CREATE INDEX attempts_by_user_challenge ON user_challenge_attempts (user_id, challenge_id);
