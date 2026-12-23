-- =============================================================================
-- 0005  progress, calendar, history, and function grants
-- =============================================================================

create or replace function public.get_progress_summary()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_res jsonb;
begin
  if v_uid is null then raise exception 'Not authenticated' using errcode = '28000'; end if;

  select jsonb_build_object(
    'level',            p.selected_level,
    'timezone',         p.timezone,
    'total_points',     coalesce(pt.total_points, 0),
    'current_streak',   coalesce(s.current_streak, 0),
    'longest_streak',   coalesce(s.longest_streak, 0),
    'streak_freezes',   coalesce(s.streak_freezes, 0),
    'total_completed',  coalesce(s.total_completed, 0),
    'last_completed',   s.last_completed_date,
    'today',            public.user_today(),
    'completed_today',  exists (
                          select 1 from public.user_challenge_attempts a
                          where a.user_id = v_uid and a.counted_for_day = public.user_today()
                        ),
    -- Accuracy counts credited attempts only, so practice runs cannot inflate it.
    'accuracy', coalesce((
      select round(100.0 * count(*) filter (where a.is_correct) / nullif(count(*), 0))
      from public.user_challenge_attempts a
      where a.user_id = v_uid and a.counted_for_day is not null
    ), 0),
    'correct_count', (
      select count(*) from public.user_challenge_attempts a
      where a.user_id = v_uid and a.counted_for_day is not null and a.is_correct
    ),
    'hint_free_count', (
      select count(*) from public.user_challenge_attempts a
      where a.user_id = v_uid and a.is_correct and a.hints_used = 0
    ),
    'by_category', coalesce((
      select jsonb_agg(jsonb_build_object(
               'slug', t.slug, 'name', t.name, 'icon', t.icon,
               'attempted', t.attempted, 'correct', t.correct
             ) order by t.attempted desc)
      from (
        select cat.slug, cat.name, cat.icon,
               count(*) as attempted,
               count(*) filter (where a.is_correct) as correct
        from public.user_challenge_attempts a
        join public.challenges c on c.id = a.challenge_id
        join public.challenge_categories cat on cat.id = c.category_id
        where a.user_id = v_uid
        group by cat.slug, cat.name, cat.icon
      ) t
    ), '[]'::jsonb),
    'by_difficulty', coalesce((
      select jsonb_agg(jsonb_build_object(
               'difficulty', t.difficulty, 'attempted', t.attempted, 'correct', t.correct
             ) order by t.difficulty)
      from (
        select c.difficulty,
               count(*) as attempted,
               count(*) filter (where a.is_correct) as correct
        from public.user_challenge_attempts a
        join public.challenges c on c.id = a.challenge_id
        where a.user_id = v_uid
        group by c.difficulty
      ) t
    ), '[]'::jsonb)
  ) into v_res
  from public.profiles p
  left join public.user_points  pt on pt.user_id = p.id
  left join public.user_streaks s  on s.user_id  = p.id
  where p.id = v_uid;

  return v_res;
end;
$$;

-- ---------------------------------------------------------------------------
-- Completion calendar: one row per day, newest last.
-- ---------------------------------------------------------------------------
create or replace function public.get_streak_calendar(p_days integer default 35)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid   uuid := auth.uid();
  v_today date;
  v_days  integer := least(greatest(coalesce(p_days, 35), 1), 400);
begin
  if v_uid is null then raise exception 'Not authenticated' using errcode = '28000'; end if;
  v_today := public.user_today();

  return coalesce((
    select jsonb_agg(jsonb_build_object(
             'date',       d.day,
             'completed',  a.id is not null,
             'is_correct', a.is_correct,
             'is_today',   d.day = v_today
           ) order by d.day)
    from generate_series(v_today - (v_days - 1), v_today, interval '1 day') as d(day)
    left join public.user_challenge_attempts a
      on a.user_id = v_uid and a.counted_for_day = d.day::date
  ), '[]'::jsonb);
end;
$$;

-- ---------------------------------------------------------------------------
-- Past challenges: what the user has done, plus earlier ones still open for
-- practice. Never includes anything scheduled after the user's today.
-- ---------------------------------------------------------------------------
create or replace function public.get_challenge_history(
  p_limit  integer default 30,
  p_offset integer default 0
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid   uuid := auth.uid();
  v_today date;
  v_limit integer := least(greatest(coalesce(p_limit, 30), 1), 100);
begin
  if v_uid is null then raise exception 'Not authenticated' using errcode = '28000'; end if;
  v_today := public.user_today();

  return coalesce((
    select jsonb_agg(row_to_json(t)::jsonb order by t.scheduled_date desc)
    from (
      select c.id, c.title, c.description, c.difficulty, c.challenge_type,
             c.points, c.estimated_seconds, c.scheduled_date,
             cat.slug as category_slug, cat.name as category_name, cat.icon as category_icon,
             best.is_correct    as my_is_correct,
             best.points_earned as my_points,
             best.hints_used    as my_hints_used,
             best.completed_at  as my_completed_at,
             best.counted_for_day is not null as counted_for_streak,
             best.id is not null as attempted
      from public.challenges c
      join public.challenge_categories cat on cat.id = c.category_id
      left join lateral (
        select a.* from public.user_challenge_attempts a
        where a.user_id = v_uid and a.challenge_id = c.id
        order by a.counted_for_day desc nulls last, a.completed_at desc
        limit 1
      ) best on true
      where c.status = 'published'
        and c.scheduled_date is not null
        and c.scheduled_date <= v_today
      order by c.scheduled_date desc
      limit v_limit offset greatest(coalesce(p_offset, 0), 0)
    ) t
  ), '[]'::jsonb);
end;
$$;

-- ---------------------------------------------------------------------------
-- A revisited challenge needs its explanation back without a new submission.
-- Only released challenges the user has already attempted.
-- ---------------------------------------------------------------------------
create or replace function public.get_challenge_review(p_challenge_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_ch  record;
  v_ans jsonb;
begin
  if v_uid is null then raise exception 'Not authenticated' using errcode = '28000'; end if;

  select c.id, c.explanation, c.hints into v_ch
  from public.challenges c
  where c.id = p_challenge_id
    and c.status = 'published'
    and c.scheduled_date <= public.user_today();

  if not found then raise exception 'Challenge not available' using errcode = 'P0002'; end if;

  if not exists (
    select 1 from public.user_challenge_attempts a
    where a.user_id = v_uid and a.challenge_id = p_challenge_id
  ) then
    raise exception 'Not attempted yet' using errcode = 'P0002';
  end if;

  select a.answer_data into v_ans
  from private.challenge_answers a where a.challenge_id = p_challenge_id;

  return jsonb_build_object(
    'explanation',    v_ch.explanation,
    'hints',          v_ch.hints,
    'correct_answer', v_ans
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- Function grants. Only these entry points are callable by a signed-in user;
-- everything in `private` stays unreachable.
-- ---------------------------------------------------------------------------
revoke all on function public.get_daily_challenge()                      from public, anon;
revoke all on function public.get_hint(uuid, integer)                    from public, anon;
revoke all on function public.submit_challenge_attempt(uuid, jsonb, integer, integer) from public, anon;
revoke all on function public.get_progress_summary()                     from public, anon;
revoke all on function public.get_streak_calendar(integer)               from public, anon;
revoke all on function public.get_challenge_history(integer, integer)    from public, anon;
revoke all on function public.get_challenge_review(uuid)                 from public, anon;

grant execute on function public.get_daily_challenge()                   to authenticated;
grant execute on function public.get_hint(uuid, integer)                 to authenticated;
grant execute on function public.submit_challenge_attempt(uuid, jsonb, integer, integer) to authenticated;
grant execute on function public.get_progress_summary()                  to authenticated;
grant execute on function public.get_streak_calendar(integer)            to authenticated;
grant execute on function public.get_challenge_history(integer, integer) to authenticated;
grant execute on function public.get_challenge_review(uuid)              to authenticated;
grant execute on function public.user_today()                            to authenticated;
grant execute on function public.is_admin()                              to authenticated;
