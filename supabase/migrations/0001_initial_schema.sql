-- =============================================================================
-- Synapse — daily brain training platform
-- 0001  core schema, row level security, and the server-side challenge engine
-- =============================================================================
-- Design notes
--   * Correct answers live in the `private` schema, which PostgREST does not
--     expose. No client can read them at any privilege level; only the
--     SECURITY DEFINER functions below ever touch them.
--   * Every date decision (what is "today", did the streak break) is made in
--     the user's own timezone, server side, never from a client clock.
--   * Daily credit is enforced by a unique index, not by application logic.
-- =============================================================================

create extension if not exists pgcrypto;

create schema if not exists private;
revoke all on schema private from anon, authenticated;

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------
create table public.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  name          text        not null default '',
  email         text        not null default '',
  selected_level smallint   not null default 1 check (selected_level between 1 and 5),
  timezone      text        not null default 'UTC',
  age_group     text        null,
  occupation    text        null,
  is_admin      boolean     not null default false,
  onboarded_at  timestamptz null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

comment on table public.profiles is
  'One row per signed-up user. `selected_level` is chosen by the user and may be changed at any time; it is never inferred from age or occupation.';
comment on column public.profiles.timezone is
  'IANA zone, e.g. Asia/Kolkata. Every streak and daily-challenge date is computed in this zone.';
comment on column public.profiles.is_admin is
  'Checked by the admin RLS policies. Only an existing admin or the service role can set it.';

-- ---------------------------------------------------------------------------
-- challenge categories
-- ---------------------------------------------------------------------------
create table public.challenge_categories (
  id          uuid primary key default gen_random_uuid(),
  slug        text unique not null,
  name        text        not null,
  description text        not null default '',
  icon        text        not null default 'brain',
  sort_order  smallint    not null default 0
);

-- ---------------------------------------------------------------------------
-- challenges
-- ---------------------------------------------------------------------------
create type public.challenge_status as enum ('draft', 'scheduled', 'published', 'archived');

create table public.challenges (
  id                uuid primary key default gen_random_uuid(),
  title             text     not null,
  description       text     not null default '',
  category_id       uuid     not null references public.challenge_categories (id) on delete restrict,
  difficulty        smallint not null check (difficulty between 1 and 5),
  challenge_type    text     not null check (challenge_type in (
                      'mcq', 'numeric', 'text', 'sequence',
                      'sudoku', 'water_sort', 'matchstick',
                      'grid_fill', 'ordering', 'memory', 'visual_mcq'
                    )),
  instructions      text     not null default '',
  -- Everything the renderer needs, minus the answer. Shape depends on challenge_type.
  question_data     jsonb    not null default '{}'::jsonb,
  -- Ordered, progressive hints. Each: { "text": "...", "cost": 5 }
  hints             jsonb    not null default '[]'::jsonb,
  -- { "summary", "steps": [], "approach", "common_mistake", "tip", "takeaway" }
  explanation       jsonb    not null default '{}'::jsonb,
  points            smallint not null default 50 check (points > 0),
  estimated_seconds integer  not null default 180 check (estimated_seconds > 0),
  scheduled_date    date     null,
  status            public.challenge_status not null default 'draft',
  created_by        uuid     null references auth.users (id) on delete set null,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

comment on column public.challenges.question_data is
  'Renderer payload. Must never contain the answer — that lives in private.challenge_answers.';

-- One published challenge per level per calendar day.
create unique index challenges_one_per_day_per_level
  on public.challenges (scheduled_date, difficulty)
  where status in ('scheduled', 'published');

create index challenges_schedule_lookup
  on public.challenges (difficulty, scheduled_date desc)
  where status = 'published';

create index challenges_category on public.challenges (category_id);
create index challenges_status on public.challenges (status);

-- ---------------------------------------------------------------------------
-- answers — private schema, unreachable through the API
-- ---------------------------------------------------------------------------
create table private.challenge_answers (
  challenge_id uuid primary key references public.challenges (id) on delete cascade,
  -- Shape depends on challenge_type, e.g. { "value": 42 } or { "grid": [[...]] }
  answer_data  jsonb not null,
  -- How to compare a submission against answer_data.
  validator    text  not null default 'exact' check (validator in (
                 'exact', 'numeric', 'text_normalized', 'set_equal',
                 'grid_equal', 'sudoku_solution', 'water_sort_solved', 'predicate'
               )),
  updated_at   timestamptz not null default now()
);

comment on table private.challenge_answers is
  'Correct answers. The `private` schema is not exposed by PostgREST, so no client role can read this table. Only the SECURITY DEFINER functions in `public` may read it.';

-- ---------------------------------------------------------------------------
-- attempts
-- ---------------------------------------------------------------------------
create table public.user_challenge_attempts (
  id                 uuid primary key default gen_random_uuid(),
  user_id            uuid not null references auth.users (id) on delete cascade,
  challenge_id       uuid not null references public.challenges (id) on delete cascade,
  submitted_answer   jsonb    not null default '{}'::jsonb,
  is_correct         boolean  not null,
  hints_used         smallint not null default 0 check (hints_used >= 0),
  points_earned      integer  not null default 0,
  time_spent_seconds integer  not null default 0 check (time_spent_seconds >= 0),
  -- True only for the attempt that counted towards the streak for that day.
  counted_for_day    date     null,
  completed_at       timestamptz not null default now()
);

comment on column public.user_challenge_attempts.counted_for_day is
  'The user-local date this attempt earned daily credit for, or NULL for practice and repeat attempts. A partial unique index makes double credit impossible.';

-- The hard guarantee behind "one daily credit per user per day".
create unique index attempts_one_credit_per_user_per_day
  on public.user_challenge_attempts (user_id, counted_for_day)
  where counted_for_day is not null;

create index attempts_by_user on public.user_challenge_attempts (user_id, completed_at desc);
create index attempts_by_user_challenge on public.user_challenge_attempts (user_id, challenge_id);

-- ---------------------------------------------------------------------------
-- streaks
-- ---------------------------------------------------------------------------
create table public.user_streaks (
  user_id             uuid primary key references auth.users (id) on delete cascade,
  current_streak      integer not null default 0 check (current_streak >= 0),
  longest_streak      integer not null default 0 check (longest_streak >= 0),
  last_completed_date date    null,
  streak_freezes      smallint not null default 1 check (streak_freezes >= 0),
  total_completed     integer not null default 0 check (total_completed >= 0),
  updated_at          timestamptz not null default now()
);

comment on column public.user_streaks.streak_freezes is
  'Spent automatically when exactly one day was missed, which keeps the streak alive instead of resetting it.';

-- ---------------------------------------------------------------------------
-- points
-- ---------------------------------------------------------------------------
create table public.user_points (
  user_id      uuid primary key references auth.users (id) on delete cascade,
  total_points integer not null default 0 check (total_points >= 0),
  updated_at   timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- achievements
-- ---------------------------------------------------------------------------
create table public.achievements (
  id             uuid primary key default gen_random_uuid(),
  slug           text unique not null,
  name           text not null,
  description    text not null,
  icon           text not null default 'award',
  -- How the milestone is measured.
  milestone_type text not null check (milestone_type in (
                   'challenges_completed', 'streak_days', 'category_completed',
                   'difficulty_completed', 'no_hint_solves', 'points_total'
                 )),
  milestone_value integer not null check (milestone_value > 0),
  -- Set for category_completed / difficulty_completed milestones.
  category_slug  text null,
  difficulty     smallint null check (difficulty between 1 and 5),
  points_reward  integer not null default 0 check (points_reward >= 0),
  sort_order     smallint not null default 0
);

create table public.user_achievements (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references auth.users (id) on delete cascade,
  achievement_id uuid not null references public.achievements (id) on delete cascade,
  unlocked_at    timestamptz not null default now(),
  unique (user_id, achievement_id)
);

create index user_achievements_by_user on public.user_achievements (user_id, unlocked_at desc);
