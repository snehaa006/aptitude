-- =============================================================================
-- Engine tests. Any failed assertion aborts the script with an error.
-- =============================================================================
\set ON_ERROR_STOP on
set client_min_messages = notice;

create or replace function pg_temp.ok(p_cond boolean, p_label text)
returns void language plpgsql as $$
begin
  if p_cond then
    raise notice 'PASS  %', p_label;
  else
    raise exception 'FAIL  %', p_label;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- A signed-up user gets a profile, a streak row and a points row.
-- ---------------------------------------------------------------------------
insert into auth.users (id, email, raw_user_meta_data)
values ('11111111-1111-1111-1111-111111111111', 'asha@example.com',
        '{"name":"Asha Verma","timezone":"Asia/Kolkata"}'::jsonb);

select pg_temp.ok(
  (select count(*) = 1 from public.profiles where id = '11111111-1111-1111-1111-111111111111'),
  'signup creates a profile row');
select pg_temp.ok(
  (select name = 'Asha Verma' and timezone = 'Asia/Kolkata'
   from public.profiles where id = '11111111-1111-1111-1111-111111111111'),
  'signup carries name and timezone through from metadata');
select pg_temp.ok(
  (select count(*) = 1 from public.user_streaks where user_id = '11111111-1111-1111-1111-111111111111')
  and (select count(*) = 1 from public.user_points where user_id = '11111111-1111-1111-1111-111111111111'),
  'signup creates streak and points rows');

-- Impersonate Asha from here on.
set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
update public.profiles set selected_level = 3
  where id = '11111111-1111-1111-1111-111111111111';

-- ---------------------------------------------------------------------------
-- Timezone handling: "today" follows the profile, not the server.
-- ---------------------------------------------------------------------------
do $$
declare d_kiritimati date; d_niue date;
begin
  update public.profiles set timezone = 'Pacific/Kiritimati'
    where id = '11111111-1111-1111-1111-111111111111';
  d_kiritimati := public.user_today();
  update public.profiles set timezone = 'Pacific/Niue'
    where id = '11111111-1111-1111-1111-111111111111';
  d_niue := public.user_today();
  perform pg_temp.ok(d_kiritimati >= d_niue,
    format('user_today respects timezone (UTC+14 %s >= UTC-11 %s)', d_kiritimati, d_niue));
  update public.profiles set timezone = 'Asia/Kolkata'
    where id = '11111111-1111-1111-1111-111111111111';
end $$;

-- ---------------------------------------------------------------------------
-- Today's challenge is served, and it carries no answer.
-- ---------------------------------------------------------------------------
do $$
declare v jsonb;
begin
  v := public.get_daily_challenge();
  perform pg_temp.ok((v ->> 'available')::boolean, 'a challenge exists for today at level 3');
  perform pg_temp.ok((v -> 'challenge' ->> 'difficulty')::int = 3, 'served challenge matches the chosen level');
  perform pg_temp.ok(not (v::text ilike '%answer_data%'), 'daily challenge payload contains no answer_data');
  perform pg_temp.ok((v -> 'challenge' ->> 'hint_count')::int = 3, 'hint count is exposed but hint text is not');
  perform pg_temp.ok(not (v -> 'challenge' ? 'hints'), 'hint text is withheld from the challenge payload');
  perform pg_temp.ok(not (v ->> 'completed')::boolean, 'challenge starts uncompleted');
end $$;

-- ---------------------------------------------------------------------------
-- A wrong answer still completes the day, but earns only effort credit.
-- ---------------------------------------------------------------------------
do $$
declare cid uuid; v jsonb;
begin
  cid := (public.get_daily_challenge() -> 'challenge' ->> 'id')::uuid;
  v := public.submit_challenge_attempt(cid, '{"value": 99}'::jsonb, 0, 45);
  perform pg_temp.ok(not (v ->> 'is_correct')::boolean, 'a wrong numeric answer is judged incorrect');
  perform pg_temp.ok((v ->> 'points_earned')::int = 10, 'an incorrect credited attempt earns effort points only');
  perform pg_temp.ok((v -> 'streak' ->> 'current')::int = 1, 'completing the day starts the streak at 1');
  perform pg_temp.ok(v -> 'correct_answer' is not null, 'the correct answer is returned after submitting');
  perform pg_temp.ok(v -> 'explanation' ->> 'summary' is not null, 'the explanation is returned after submitting');
end $$;

-- ---------------------------------------------------------------------------
-- Daily credit is taken exactly once, however many times you submit.
-- ---------------------------------------------------------------------------
do $$
declare cid uuid; v jsonb; pts_before int;
begin
  cid := (public.get_daily_challenge() -> 'challenge' ->> 'id')::uuid;
  select total_points into pts_before from public.user_points
    where user_id = '11111111-1111-1111-1111-111111111111';

  v := public.submit_challenge_attempt(cid, '{"value": 16}'::jsonb, 0, 30);
  perform pg_temp.ok((v ->> 'is_correct')::boolean, 'the correct numeric answer is judged correct');
  perform pg_temp.ok((v ->> 'was_practice')::boolean, 'a second submission the same day is practice, not credit');
  perform pg_temp.ok((v ->> 'points_earned')::int = 0, 'practice attempts earn no points');
  perform pg_temp.ok(
    (select total_points from public.user_points
      where user_id = '11111111-1111-1111-1111-111111111111') = pts_before,
    'practice attempts do not move the points total');
  perform pg_temp.ok((v -> 'streak' ->> 'current')::int = 1, 'practice attempts do not move the streak');
  perform pg_temp.ok(
    (select count(*) from public.user_challenge_attempts
      where user_id = '11111111-1111-1111-1111-111111111111'
        and counted_for_day = public.user_today()) = 1,
    'exactly one attempt holds the daily credit');
end $$;

-- ---------------------------------------------------------------------------
-- Points: unaided solve pays a bonus, hints cost, difficulty pays more.
-- ---------------------------------------------------------------------------
do $$
declare cid uuid; v jsonb; base int; diff int;
begin
  -- Clear today's credit so the next submission is credited again.
  delete from public.user_challenge_attempts
   where user_id = '11111111-1111-1111-1111-111111111111';
  update public.user_streaks set current_streak = 0, longest_streak = 0,
         last_completed_date = null, total_completed = 0
   where user_id = '11111111-1111-1111-1111-111111111111';
  update public.user_points set total_points = 0
   where user_id = '11111111-1111-1111-1111-111111111111';

  cid := (public.get_daily_challenge() -> 'challenge' ->> 'id')::uuid;
  select points, difficulty into base, diff from public.challenges where id = cid;

  v := public.submit_challenge_attempt(cid, '{"value": 16}'::jsonb, 0, 30);
  perform pg_temp.ok(
    (v ->> 'points_earned')::int = base + (diff - 1) * 10 + round(base * 0.30),
    format('unaided correct solve pays base + difficulty + 30%% bonus (%s)', v ->> 'points_earned'));

  delete from public.user_challenge_attempts
   where user_id = '11111111-1111-1111-1111-111111111111';
  update public.user_streaks set current_streak = 0, last_completed_date = null, total_completed = 0
   where user_id = '11111111-1111-1111-1111-111111111111';

  v := public.submit_challenge_attempt(cid, '{"value": 16}'::jsonb, 2, 30);
  perform pg_temp.ok(
    (v ->> 'points_earned')::int = base + (diff - 1) * 10 - least(round(base * 0.15) * 2, round(base * 0.50)),
    format('two hints reduce the award and forfeit the bonus (%s)', v ->> 'points_earned'));
end $$;
