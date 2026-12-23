-- =============================================================================
-- Streak transitions, achievements, validators, and the security boundary.
-- =============================================================================
\set ON_ERROR_STOP on
set client_min_messages = notice;

create or replace function pg_temp.ok(p_cond boolean, p_label text)
returns void language plpgsql as $$
begin
  if p_cond then raise notice 'PASS  %', p_label;
  else raise exception 'FAIL  %', p_label; end if;
end $$;

-- Reset Asha to a clean slate.
set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
delete from public.user_challenge_attempts where user_id = '11111111-1111-1111-1111-111111111111';
delete from public.user_achievements      where user_id = '11111111-1111-1111-1111-111111111111';
update public.user_streaks set current_streak = 0, longest_streak = 0,
       last_completed_date = null, streak_freezes = 1, total_completed = 0
 where user_id = '11111111-1111-1111-1111-111111111111';
update public.user_points set total_points = 0
 where user_id = '11111111-1111-1111-1111-111111111111';

-- ---------------------------------------------------------------------------
-- Streak: consecutive day extends it.
-- ---------------------------------------------------------------------------
do $$
declare cid uuid; v jsonb;
begin
  update public.user_streaks
     set current_streak = 5, longest_streak = 5, last_completed_date = public.user_today() - 1
   where user_id = '11111111-1111-1111-1111-111111111111';

  cid := (public.get_daily_challenge() -> 'challenge' ->> 'id')::uuid;
  v := public.submit_challenge_attempt(cid, '{"value": 16}'::jsonb, 0, 30);

  perform pg_temp.ok((v -> 'streak' ->> 'current')::int = 6, 'finishing on a consecutive day extends the streak to 6');
  perform pg_temp.ok((v -> 'streak' ->> 'longest')::int = 6, 'longest streak follows the current streak up');
  perform pg_temp.ok(not (v -> 'streak' ->> 'freeze_used')::boolean, 'no freeze is spent on an unbroken chain');
end $$;

-- ---------------------------------------------------------------------------
-- Streak: exactly one missed day spends a freeze and keeps the chain.
-- ---------------------------------------------------------------------------
do $$
declare cid uuid; v jsonb;
begin
  delete from public.user_challenge_attempts where user_id = '11111111-1111-1111-1111-111111111111';
  update public.user_streaks
     set current_streak = 9, longest_streak = 9,
         last_completed_date = public.user_today() - 2, streak_freezes = 1
   where user_id = '11111111-1111-1111-1111-111111111111';

  cid := (public.get_daily_challenge() -> 'challenge' ->> 'id')::uuid;
  v := public.submit_challenge_attempt(cid, '{"value": 16}'::jsonb, 0, 30);

  perform pg_temp.ok((v -> 'streak' ->> 'current')::int = 10, 'one missed day with a freeze continues the streak');
  perform pg_temp.ok((v -> 'streak' ->> 'freeze_used')::boolean, 'the freeze is reported as spent');
  perform pg_temp.ok((v -> 'streak' ->> 'freezes')::int = 0, 'the freeze is actually deducted');
end $$;

-- ---------------------------------------------------------------------------
-- Streak: one missed day with no freeze left resets to 1.
-- ---------------------------------------------------------------------------
do $$
declare cid uuid; v jsonb;
begin
  delete from public.user_challenge_attempts where user_id = '11111111-1111-1111-1111-111111111111';
  update public.user_streaks
     set current_streak = 12, longest_streak = 12,
         last_completed_date = public.user_today() - 2, streak_freezes = 0
   where user_id = '11111111-1111-1111-1111-111111111111';

  cid := (public.get_daily_challenge() -> 'challenge' ->> 'id')::uuid;
  v := public.submit_challenge_attempt(cid, '{"value": 16}'::jsonb, 0, 30);

  perform pg_temp.ok((v -> 'streak' ->> 'current')::int = 1, 'a missed day without a freeze resets the streak to 1');
  perform pg_temp.ok((v -> 'streak' ->> 'longest')::int = 12, 'the longest streak is preserved after a reset');
end $$;

-- ---------------------------------------------------------------------------
-- Streak: two or more missed days always resets, freeze or not.
-- ---------------------------------------------------------------------------
do $$
declare cid uuid; v jsonb;
begin
  delete from public.user_challenge_attempts where user_id = '11111111-1111-1111-1111-111111111111';
  update public.user_streaks
     set current_streak = 20, last_completed_date = public.user_today() - 3, streak_freezes = 2
   where user_id = '11111111-1111-1111-1111-111111111111';

  cid := (public.get_daily_challenge() -> 'challenge' ->> 'id')::uuid;
  v := public.submit_challenge_attempt(cid, '{"value": 16}'::jsonb, 0, 30);

  perform pg_temp.ok((v -> 'streak' ->> 'current')::int = 1, 'three-day gap resets the streak even with freezes available');
  perform pg_temp.ok((v -> 'streak' ->> 'freezes')::int = 2, 'no freeze is wasted on an unrecoverable gap');
end $$;

-- ---------------------------------------------------------------------------
-- Achievements unlock, and their reward lands in the points total.
-- ---------------------------------------------------------------------------
do $$
declare cid uuid; v jsonb; slugs text[];
begin
  delete from public.user_challenge_attempts where user_id = '11111111-1111-1111-1111-111111111111';
  delete from public.user_achievements      where user_id = '11111111-1111-1111-1111-111111111111';
  update public.user_streaks set current_streak = 6, longest_streak = 6,
         last_completed_date = public.user_today() - 1, total_completed = 6
   where user_id = '11111111-1111-1111-1111-111111111111';
  update public.user_points set total_points = 0
   where user_id = '11111111-1111-1111-1111-111111111111';

  cid := (public.get_daily_challenge() -> 'challenge' ->> 'id')::uuid;
  v := public.submit_challenge_attempt(cid, '{"value": 16}'::jsonb, 0, 30);

  select array_agg(x ->> 'slug') into slugs from jsonb_array_elements(v -> 'new_achievements') x;
  perform pg_temp.ok(slugs @> array['first-challenge'], 'First Challenge unlocks on a completed challenge');
  perform pg_temp.ok(slugs @> array['seven-day-thinker'], '7-Day Thinker unlocks when the streak reaches 7');
  perform pg_temp.ok(slugs @> array['three-day-spark'], 'Three-Day Spark unlocks retroactively at a 7-day streak');
  perform pg_temp.ok(
    (select total_points from public.user_points where user_id = '11111111-1111-1111-1111-111111111111')
      > (v ->> 'points_earned')::int,
    'achievement rewards are added on top of the challenge points');
  perform pg_temp.ok(
    (select count(*) from public.user_achievements
      where user_id = '11111111-1111-1111-1111-111111111111') >= 3,
    'unlocked achievements are persisted');
end $$;

-- Re-running must not unlock the same achievement twice.
do $$
declare cid uuid; v jsonb; n_before int;
begin
  select count(*) into n_before from public.user_achievements
   where user_id = '11111111-1111-1111-1111-111111111111';
  delete from public.user_challenge_attempts where user_id = '11111111-1111-1111-1111-111111111111';
  update public.user_streaks set last_completed_date = public.user_today() - 1
   where user_id = '11111111-1111-1111-1111-111111111111';

  cid := (public.get_daily_challenge() -> 'challenge' ->> 'id')::uuid;
  v := public.submit_challenge_attempt(cid, '{"value": 16}'::jsonb, 0, 30);

  perform pg_temp.ok(jsonb_array_length(v -> 'new_achievements') = 0
                     or not (v -> 'new_achievements')::text ilike '%first-challenge%',
    'an already-earned achievement is not re-awarded');
end $$;

-- ---------------------------------------------------------------------------
-- Accuracy reflects credited attempts only.
-- ---------------------------------------------------------------------------
do $$
declare v jsonb;
begin
  v := public.get_progress_summary();
  perform pg_temp.ok((v ->> 'accuracy')::int = 100, 'accuracy is 100% after one correct credited attempt');
  perform pg_temp.ok((v ->> 'completed_today')::boolean, 'progress reports today as completed');
  perform pg_temp.ok(jsonb_array_length(v -> 'by_category') >= 1, 'per-category breakdown is populated');
end $$;

-- ---------------------------------------------------------------------------
-- Validators
-- ---------------------------------------------------------------------------
do $$
begin
  perform pg_temp.ok(
    private.is_valid_sudoku('[[1,2,3,4],[3,4,1,2],[2,1,4,3],[4,3,2,1]]'::jsonb),
    'sudoku validator accepts a valid 4x4 solution');
  perform pg_temp.ok(
    not private.is_valid_sudoku('[[1,2,3,4],[3,4,1,2],[2,1,4,3],[4,3,1,2]]'::jsonb),
    'sudoku validator rejects a grid with a repeated value');
  perform pg_temp.ok(
    not private.is_valid_sudoku('[[1,2],[2,1]]'::jsonb),
    'sudoku validator rejects an unsupported size');
  perform pg_temp.ok(
    private.matches_givens('[[1,2,3,4],[3,4,1,2],[2,1,4,3],[4,3,2,1]]'::jsonb,
                           '[[1,0,0,4],[0,0,0,0],[0,0,0,0],[4,0,0,1]]'::jsonb),
    'given cells are honoured when they agree');
  perform pg_temp.ok(
    not private.matches_givens('[[1,2,3,4],[3,4,1,2],[2,1,4,3],[4,3,2,1]]'::jsonb,
                               '[[2,0,0,4],[0,0,0,0],[0,0,0,0],[0,0,0,0]]'::jsonb),
    'a solution that overwrites a given cell is rejected');

  perform pg_temp.ok(
    private.is_water_sort_solved('[["red","red","red"],["blue","blue","blue"],[]]'::jsonb),
    'water sort validator accepts fully separated tubes');
  perform pg_temp.ok(
    not private.is_water_sort_solved('[["red","blue"],["blue","red"],[]]'::jsonb),
    'water sort validator rejects mixed tubes');
  perform pg_temp.ok(
    not private.is_water_sort_solved('[["red"],["red"],[]]'::jsonb),
    'water sort validator rejects one colour split across two tubes');
end $$;

-- Ordering challenges compare order-sensitively.
do $$
declare cid uuid; v jsonb;
begin
  select id into cid from public.challenges
   where challenge_type = 'ordering' and scheduled_date = public.user_today();

  delete from public.user_challenge_attempts where user_id = '11111111-1111-1111-1111-111111111111';
  v := public.submit_challenge_attempt(cid,
        '{"order":["satpura","konkan","deccan","vindhya","nilgiri"]}'::jsonb, 0, 60);
  perform pg_temp.ok((v ->> 'is_correct')::boolean, 'ordering challenge accepts the correct order');

  v := public.submit_challenge_attempt(cid,
        '{"order":["konkan","satpura","deccan","vindhya","nilgiri"]}'::jsonb, 0, 60);
  perform pg_temp.ok(not (v ->> 'is_correct')::boolean, 'ordering challenge rejects a shuffled order');
end $$;

-- Grid-fill challenges compare the whole grid.
do $$
declare cid uuid; v jsonb;
begin
  select id into cid from public.challenges
   where challenge_type = 'grid_fill' and scheduled_date = public.user_today();

  delete from public.user_challenge_attempts where user_id = '11111111-1111-1111-1111-111111111111';
  v := public.submit_challenge_attempt(cid, '{"grid":[[2,7,6],[9,5,1],[4,3,8]]}'::jsonb, 0, 60);
  perform pg_temp.ok((v ->> 'is_correct')::boolean, 'magic square accepts the correct completion');

  v := public.submit_challenge_attempt(cid, '{"grid":[[2,7,6],[9,5,1],[4,8,3]]}'::jsonb, 0, 60);
  perform pg_temp.ok(not (v ->> 'is_correct')::boolean, 'magic square rejects a wrong completion');
end $$;
