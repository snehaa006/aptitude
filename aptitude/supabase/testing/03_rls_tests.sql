-- =============================================================================
-- The security boundary, exercised as the `authenticated` role so that RLS,
-- schema privileges and column grants are all genuinely in force.
-- =============================================================================
\set ON_ERROR_STOP on
set client_min_messages = notice;

create or replace function pg_temp.ok(p_cond boolean, p_label text)
returns void language plpgsql as $$
begin
  if p_cond then raise notice 'PASS  %', p_label;
  else raise exception 'FAIL  %', p_label; end if;
end $$;

-- A second user, so cross-user isolation can be checked.
insert into auth.users (id, email, raw_user_meta_data)
values ('22222222-2222-2222-2222-222222222222', 'rahul@example.com',
        '{"name":"Rahul Iyer","timezone":"Asia/Kolkata"}'::jsonb)
on conflict (id) do nothing;

-- Asha, acting through the API role.
set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
set role authenticated;

-- ---------------------------------------------------------------------------
-- Answers are unreachable.
-- ---------------------------------------------------------------------------
do $$
begin
  begin
    perform 1 from private.challenge_answers limit 1;
    perform pg_temp.ok(false, 'private.challenge_answers must not be readable');
  exception when insufficient_privilege or invalid_schema_name then
    perform pg_temp.ok(true, 'private.challenge_answers is unreachable by a signed-in user');
  end;
end $$;

do $$
begin
  perform pg_temp.ok(
    not exists (
      select 1 from information_schema.columns
      where table_schema = 'public' and table_name = 'challenges'
        and column_name in ('answer_data', 'answer', 'solution')
    ),
    'the challenges table has no answer column at all');
end $$;

-- ---------------------------------------------------------------------------
-- Tomorrow stays hidden; today and the past are visible.
-- ---------------------------------------------------------------------------
do $$
declare n_future int; n_visible int; n_total int;
begin
  select count(*) into n_future from public.challenges
   where scheduled_date > public.user_today();
  perform pg_temp.ok(n_future = 0, 'challenges scheduled after today are invisible');

  select count(*) into n_visible from public.challenges;
  perform pg_temp.ok(n_visible > 0, 'released challenges are visible');

  -- 45 rows exist in total; a user should see only the 25 already released.
  select count(*) into n_total from public.challenges where scheduled_date <= public.user_today();
  perform pg_temp.ok(n_visible = n_total,
    format('a user sees exactly the released challenges (%s of them)', n_visible));
end $$;

do $$
begin
  begin
    perform public.get_hint(
      (select id from public.challenges
        where scheduled_date = public.user_today() order by difficulty limit 1), 0);
    perform pg_temp.ok(true, 'hints are available for a released challenge');
  exception when others then
    perform pg_temp.ok(false, 'hints should be available for a released challenge: ' || sqlerrm);
  end;
end $$;

-- ---------------------------------------------------------------------------
-- A user cannot promote themselves to admin.
-- ---------------------------------------------------------------------------
do $$
begin
  begin
    update public.profiles set is_admin = true
     where id = '11111111-1111-1111-1111-111111111111';
    perform pg_temp.ok(false, 'a user must not be able to set is_admin');
  exception when insufficient_privilege then
    perform pg_temp.ok(true, 'is_admin is not writable by a signed-in user');
  end;

  perform pg_temp.ok(not public.is_admin(), 'the test user is still not an admin');
end $$;

-- A user may change their own level and timezone.
do $$
begin
  update public.profiles set selected_level = 2, timezone = 'Asia/Kolkata'
   where id = '11111111-1111-1111-1111-111111111111';
  perform pg_temp.ok(
    (select selected_level from public.profiles
      where id = '11111111-1111-1111-1111-111111111111') = 2,
    'a user can change their own difficulty level at any time');
  update public.profiles set selected_level = 3
   where id = '11111111-1111-1111-1111-111111111111';
end $$;

-- ---------------------------------------------------------------------------
-- Progress rows are private and writable only through the engine.
-- ---------------------------------------------------------------------------
do $$
declare n int;
begin
  select count(*) into n from public.user_challenge_attempts
   where user_id = '22222222-2222-2222-2222-222222222222';
  perform pg_temp.ok(n = 0, 'another user''s attempts are invisible');

  select count(*) into n from public.user_points
   where user_id = '22222222-2222-2222-2222-222222222222';
  perform pg_temp.ok(n = 0, 'another user''s points are invisible');

  select count(*) into n from public.user_streaks
   where user_id = '22222222-2222-2222-2222-222222222222';
  perform pg_temp.ok(n = 0, 'another user''s streak is invisible');
end $$;

do $$
begin
  begin
    insert into public.user_challenge_attempts
      (user_id, challenge_id, is_correct, points_earned, counted_for_day)
    values ('11111111-1111-1111-1111-111111111111',
            (select id from public.challenges limit 1), true, 99999, public.user_today());
    perform pg_temp.ok(false, 'direct attempt inserts must be refused');
  exception when insufficient_privilege then
    perform pg_temp.ok(true, 'attempts cannot be inserted directly, only through the engine');
  end;

  begin
    update public.user_points set total_points = 999999
     where user_id = '11111111-1111-1111-1111-111111111111';
    perform pg_temp.ok(false, 'direct point writes must be refused');
  exception when insufficient_privilege then
    perform pg_temp.ok(true, 'points cannot be awarded by the client');
  end;

  begin
    update public.user_streaks set current_streak = 500
     where user_id = '11111111-1111-1111-1111-111111111111';
    perform pg_temp.ok(false, 'direct streak writes must be refused');
  exception when insufficient_privilege then
    perform pg_temp.ok(true, 'streaks cannot be edited by the client');
  end;
end $$;

-- ---------------------------------------------------------------------------
-- A non-admin cannot author or publish challenges.
-- ---------------------------------------------------------------------------
do $$
begin
  begin
    insert into public.challenges
      (title, category_id, difficulty, challenge_type, scheduled_date, status)
    values ('Smuggled challenge',
            (select id from public.challenge_categories limit 1),
            1, 'mcq', public.user_today() + 30, 'published');
    perform pg_temp.ok(false, 'a non-admin must not be able to create challenges');
  exception when insufficient_privilege then
    perform pg_temp.ok(true, 'challenge creation is refused for a non-admin');
  end;
end $$;

-- ---------------------------------------------------------------------------
-- Review requires an attempt first.
-- ---------------------------------------------------------------------------
do $$
declare cid uuid;
begin
  select id into cid from public.challenges
   where scheduled_date = public.user_today() - 4 and difficulty = 5;
  begin
    perform public.get_challenge_review(cid);
    perform pg_temp.ok(false, 'an unattempted challenge must not reveal its answer');
  exception when others then
    perform pg_temp.ok(sqlerrm like '%Not attempted%',
      'the answer to an unattempted challenge stays hidden');
  end;
end $$;

reset role;
