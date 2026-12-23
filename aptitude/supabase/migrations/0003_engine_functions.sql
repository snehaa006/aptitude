-- =============================================================================
-- 0003  the challenge engine: validation, submission, streaks, achievements
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Sudoku: validate a completed grid rather than diffing it against one stored
-- solution, so any genuinely valid completion is accepted.
-- ---------------------------------------------------------------------------
create or replace function private.is_valid_sudoku(p_grid jsonb)
returns boolean
language plpgsql
immutable
set search_path = ''
as $$
declare
  n          int;
  box_h      int;
  box_w      int;
  r          int;
  c          int;
  seen       int[];
  v          int;
  br         int;
  bc         int;
begin
  if p_grid is null or jsonb_typeof(p_grid) <> 'array' then return false; end if;
  n := jsonb_array_length(p_grid);

  -- Supported sizes and their box shapes.
  if    n = 4 then box_h := 2; box_w := 2;
  elsif n = 6 then box_h := 2; box_w := 3;
  elsif n = 9 then box_h := 3; box_w := 3;
  else return false;
  end if;

  -- Every row must be n cells of 1..n.
  for r in 0 .. n - 1 loop
    if jsonb_typeof(p_grid -> r) <> 'array' or jsonb_array_length(p_grid -> r) <> n then
      return false;
    end if;
  end loop;

  -- rows
  for r in 0 .. n - 1 loop
    seen := array_fill(0, array[n]);
    for c in 0 .. n - 1 loop
      begin
        v := (p_grid -> r -> c)::text::int;
      exception when others then return false;
      end;
      if v < 1 or v > n then return false; end if;
      if seen[v] = 1 then return false; end if;
      seen[v] := 1;
    end loop;
  end loop;

  -- columns
  for c in 0 .. n - 1 loop
    seen := array_fill(0, array[n]);
    for r in 0 .. n - 1 loop
      v := (p_grid -> r -> c)::text::int;
      if seen[v] = 1 then return false; end if;
      seen[v] := 1;
    end loop;
  end loop;

  -- boxes
  for br in 0 .. (n / box_h) - 1 loop
    for bc in 0 .. (n / box_w) - 1 loop
      seen := array_fill(0, array[n]);
      for r in br * box_h .. br * box_h + box_h - 1 loop
        for c in bc * box_w .. bc * box_w + box_w - 1 loop
          v := (p_grid -> r -> c)::text::int;
          if seen[v] = 1 then return false; end if;
          seen[v] := 1;
        end loop;
      end loop;
    end loop;
  end loop;

  return true;
end;
$$;

-- A sudoku submission must also agree with the puzzle's given cells.
create or replace function private.matches_givens(p_grid jsonb, p_givens jsonb)
returns boolean
language plpgsql
immutable
set search_path = ''
as $$
declare
  r int; c int; given jsonb;
begin
  if p_givens is null or jsonb_typeof(p_givens) <> 'array' then return true; end if;
  for r in 0 .. jsonb_array_length(p_givens) - 1 loop
    for c in 0 .. jsonb_array_length(p_givens -> r) - 1 loop
      given := p_givens -> r -> c;
      -- 0 or null marks a blank the solver had to fill.
      if given is not null and given::text not in ('0', 'null')
         and (p_grid -> r -> c)::text <> given::text then
        return false;
      end if;
    end loop;
  end loop;
  return true;
end;
$$;

-- ---------------------------------------------------------------------------
-- Water sort: solved when every non-empty tube holds exactly one colour and
-- no colour is split across tubes.
-- ---------------------------------------------------------------------------
create or replace function private.is_water_sort_solved(p_tubes jsonb)
returns boolean
language plpgsql
immutable
set search_path = ''
as $$
declare
  t int; i int; tube jsonb; colour text; first_colour text;
  owners text[] := '{}';
begin
  if p_tubes is null or jsonb_typeof(p_tubes) <> 'array' then return false; end if;

  for t in 0 .. jsonb_array_length(p_tubes) - 1 loop
    tube := p_tubes -> t;
    if jsonb_typeof(tube) <> 'array' then return false; end if;
    if jsonb_array_length(tube) = 0 then continue; end if;

    first_colour := (tube -> 0) #>> '{}';
    for i in 1 .. jsonb_array_length(tube) - 1 loop
      colour := (tube -> i) #>> '{}';
      if colour <> first_colour then return false; end if;
    end loop;

    -- each colour may claim only one tube
    if first_colour = any (owners) then return false; end if;
    owners := owners || first_colour;
  end loop;

  return true;
end;
$$;

-- ---------------------------------------------------------------------------
-- The single place a submission is judged.
-- ---------------------------------------------------------------------------
create or replace function private.validate_answer(
  p_challenge_id uuid,
  p_submitted    jsonb
)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_answer    jsonb;
  v_validator text;
  v_question  jsonb;
  v_tol       numeric;
begin
  select a.answer_data, a.validator into v_answer, v_validator
  from private.challenge_answers a
  where a.challenge_id = p_challenge_id;

  if not found then return false; end if;
  if p_submitted is null then return false; end if;

  select c.question_data into v_question from public.challenges c where c.id = p_challenge_id;

  case v_validator
    when 'exact' then
      return p_submitted = v_answer;

    when 'numeric' then
      begin
        v_tol := coalesce((v_answer ->> 'tolerance')::numeric, 0);
        return abs((p_submitted ->> 'value')::numeric - (v_answer ->> 'value')::numeric) <= v_tol;
      exception when others then return false;
      end;

    when 'text_normalized' then
      return lower(regexp_replace(coalesce(p_submitted ->> 'value', ''), '[^a-z0-9]+', '', 'gi'))
           = lower(regexp_replace(coalesce(v_answer   ->> 'value', ''), '[^a-z0-9]+', '', 'gi'));

    when 'set_equal' then
      -- order-insensitive comparison of the two arrays
      return (
        select coalesce(array_agg(x order by x), '{}')
        from jsonb_array_elements_text(coalesce(p_submitted -> 'values', '[]'::jsonb)) x
      ) = (
        select coalesce(array_agg(y order by y), '{}')
        from jsonb_array_elements_text(coalesce(v_answer -> 'values', '[]'::jsonb)) y
      );

    when 'grid_equal' then
      return (p_submitted -> 'grid') = (v_answer -> 'grid');

    when 'sudoku_solution' then
      return private.is_valid_sudoku(p_submitted -> 'grid')
         and private.matches_givens(p_submitted -> 'grid', v_question -> 'grid');

    when 'water_sort_solved' then
      return private.is_water_sort_solved(p_submitted -> 'tubes');

    else
      -- 'predicate' is reserved for future per-challenge rules; until one is
      -- defined, fall back to exact comparison rather than silently passing.
      return p_submitted = v_answer;
  end case;
end;
$$;

-- ---------------------------------------------------------------------------
-- Achievements: re-evaluated after every credited attempt. Returns the rows
-- unlocked by this call only.
-- ---------------------------------------------------------------------------
create or replace function private.evaluate_achievements(p_user uuid)
returns table (slug text, name text, description text, icon text, points_reward integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_total      integer;
  v_streak     integer;
  v_points     integer;
  v_reward     integer := 0;
begin
  select s.total_completed, s.current_streak into v_total, v_streak
  from public.user_streaks s where s.user_id = p_user;
  select p.total_points into v_points from public.user_points p where p.user_id = p_user;

  create temporary table if not exists _newly_unlocked (achievement_id uuid) on commit drop;
  delete from _newly_unlocked;

  with eligible as (
    select a.id, a.points_reward
    from public.achievements a
    where not exists (
            select 1 from public.user_achievements ua
            where ua.user_id = p_user and ua.achievement_id = a.id
          )
      and case a.milestone_type
            when 'challenges_completed' then coalesce(v_total, 0)  >= a.milestone_value
            when 'streak_days'          then coalesce(v_streak, 0) >= a.milestone_value
            when 'points_total'         then coalesce(v_points, 0) >= a.milestone_value
            when 'no_hint_solves' then (
              select count(*) from public.user_challenge_attempts at
              where at.user_id = p_user and at.is_correct and at.hints_used = 0
            ) >= a.milestone_value
            when 'category_completed' then (
              select count(*) from public.user_challenge_attempts at
              join public.challenges c on c.id = at.challenge_id
              join public.challenge_categories cat on cat.id = c.category_id
              where at.user_id = p_user and at.is_correct and cat.slug = a.category_slug
            ) >= a.milestone_value
            when 'difficulty_completed' then (
              select count(*) from public.user_challenge_attempts at
              join public.challenges c on c.id = at.challenge_id
              where at.user_id = p_user and at.is_correct and c.difficulty = a.difficulty
            ) >= a.milestone_value
            else false
          end
  ), inserted as (
    insert into public.user_achievements (user_id, achievement_id)
    select p_user, e.id from eligible e
    on conflict (user_id, achievement_id) do nothing
    returning achievement_id
  )
  insert into _newly_unlocked (achievement_id) select i.achievement_id from inserted i;

  -- Achievement point rewards land in the running total.
  select coalesce(sum(a.points_reward), 0) into v_reward
  from _newly_unlocked n join public.achievements a on a.id = n.achievement_id;

  if v_reward > 0 then
    update public.user_points
      set total_points = total_points + v_reward, updated_at = now()
    where user_id = p_user;
  end if;

  return query
    select a.slug, a.name, a.description, a.icon, a.points_reward
    from _newly_unlocked n
    join public.achievements a on a.id = n.achievement_id
    order by a.sort_order;
end;
$$;
