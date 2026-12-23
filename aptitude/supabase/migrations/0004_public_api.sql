-- =============================================================================
-- 0004  the RPC surface the client talks to
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Today's challenge for the calling user, with the answer withheld.
-- ---------------------------------------------------------------------------
create or replace function public.get_daily_challenge()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid      uuid := auth.uid();
  v_today    date;
  v_level    smallint;
  v_ch       record;
  v_attempt  record;
begin
  if v_uid is null then raise exception 'Not authenticated' using errcode = '28000'; end if;

  select p.selected_level into v_level from public.profiles p where p.id = v_uid;
  v_today := public.user_today();

  select c.id, c.title, c.description, c.difficulty, c.challenge_type, c.instructions,
         c.question_data, c.points, c.estimated_seconds, c.scheduled_date,
         jsonb_array_length(c.hints) as hint_count,
         cat.slug as category_slug, cat.name as category_name, cat.icon as category_icon
    into v_ch
  from public.challenges c
  join public.challenge_categories cat on cat.id = c.category_id
  where c.status = 'published'
    and c.scheduled_date = v_today
    and c.difficulty = v_level
  limit 1;

  if not found then
    -- Graceful fallback: no challenge authored for this level today.
    return jsonb_build_object(
      'available', false,
      'date', v_today,
      'level', v_level,
      'reason', 'no_challenge_scheduled'
    );
  end if;

  -- Has today's credit already been taken?
  select at.id, at.is_correct, at.points_earned, at.hints_used, at.completed_at
    into v_attempt
  from public.user_challenge_attempts at
  where at.user_id = v_uid and at.counted_for_day = v_today
  limit 1;

  return jsonb_build_object(
    'available', true,
    'date', v_today,
    'completed', found,
    'completed_attempt', case when found then jsonb_build_object(
        'is_correct',    v_attempt.is_correct,
        'points_earned', v_attempt.points_earned,
        'hints_used',    v_attempt.hints_used,
        'completed_at',  v_attempt.completed_at
      ) else null end,
    'challenge', jsonb_build_object(
      'id',                v_ch.id,
      'title',             v_ch.title,
      'description',       v_ch.description,
      'difficulty',        v_ch.difficulty,
      'challenge_type',    v_ch.challenge_type,
      'instructions',      v_ch.instructions,
      'question_data',     v_ch.question_data,
      'points',            v_ch.points,
      'estimated_seconds', v_ch.estimated_seconds,
      'scheduled_date',    v_ch.scheduled_date,
      'hint_count',        v_ch.hint_count,
      'category', jsonb_build_object(
        'slug', v_ch.category_slug, 'name', v_ch.category_name, 'icon', v_ch.category_icon
      )
    )
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- Reveal hints one at a time. Hint text is not shipped with the challenge, so
-- a user cannot read ahead in the payload.
-- ---------------------------------------------------------------------------
create or replace function public.get_hint(p_challenge_id uuid, p_index integer)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid   uuid := auth.uid();
  v_hints jsonb;
begin
  if v_uid is null then raise exception 'Not authenticated' using errcode = '28000'; end if;

  select c.hints into v_hints
  from public.challenges c
  where c.id = p_challenge_id
    and c.status = 'published'
    and c.scheduled_date <= public.user_today();

  if not found then raise exception 'Challenge not available' using errcode = 'P0002'; end if;
  if p_index < 0 or p_index >= jsonb_array_length(v_hints) then
    raise exception 'No such hint' using errcode = 'P0002';
  end if;

  return jsonb_build_object(
    'index', p_index,
    'total', jsonb_array_length(v_hints),
    'hint',  v_hints -> p_index
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- Submit an answer. Judges it, awards points, moves the streak, unlocks
-- achievements — all in one transaction.
-- ---------------------------------------------------------------------------
create or replace function public.submit_challenge_attempt(
  p_challenge_id uuid,
  p_answer       jsonb,
  p_hints_used   integer default 0,
  p_time_spent   integer default 0
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid         uuid := auth.uid();
  v_today       date;
  v_level       smallint;
  v_ch          record;
  v_correct     boolean;
  v_counts      boolean;
  v_points      integer := 0;
  v_base        integer;
  v_streak      record;
  v_new_current integer;
  v_freezes     integer;
  v_freeze_used boolean := false;
  v_attempt_id  uuid;
  v_achievements jsonb;
  v_answer_data jsonb;
  v_hints_used  integer := greatest(coalesce(p_hints_used, 0), 0);
begin
  if v_uid is null then raise exception 'Not authenticated' using errcode = '28000'; end if;

  v_today := public.user_today();
  select p.selected_level into v_level from public.profiles p where p.id = v_uid;

  select c.id, c.difficulty, c.points, c.scheduled_date, c.explanation,
         jsonb_array_length(c.hints) as hint_count
    into v_ch
  from public.challenges c
  where c.id = p_challenge_id
    and c.status = 'published'
    and c.scheduled_date is not null
    and c.scheduled_date <= v_today;

  if not found then
    raise exception 'Challenge not available' using errcode = 'P0002';
  end if;

  v_hints_used := least(v_hints_used, v_ch.hint_count);
  v_correct := private.validate_answer(p_challenge_id, p_answer);

  -- This attempt earns daily credit only if it is today's challenge at the
  -- user's own level and no credit has been taken yet today.
  v_counts := (v_ch.scheduled_date = v_today and v_ch.difficulty = v_level)
    and not exists (
      select 1 from public.user_challenge_attempts at
      where at.user_id = v_uid and at.counted_for_day = v_today
    );

  -- Points. Consistency and thought are rewarded, speed is not scored at all.
  if v_counts then
    v_base := v_ch.points;
    if v_correct then
      v_points := v_base + (v_ch.difficulty - 1) * 10;          -- harder levels pay more
      if v_hints_used = 0 then
        v_points := v_points + round(v_base * 0.30);            -- unaided bonus
      else
        v_points := v_points - least(round(v_base * 0.15) * v_hints_used, round(v_base * 0.50));
      end if;
    else
      v_points := 10;                                           -- showing up still counts
    end if;
    v_points := greatest(v_points, 0);
  end if;

  -- Record the attempt. The partial unique index is the real guard against
  -- double credit; if two submissions race, the loser is stored as practice.
  begin
    insert into public.user_challenge_attempts (
      user_id, challenge_id, submitted_answer, is_correct,
      hints_used, points_earned, time_spent_seconds, counted_for_day
    )
    values (
      v_uid, p_challenge_id, coalesce(p_answer, '{}'::jsonb), v_correct,
      v_hints_used, v_points, greatest(coalesce(p_time_spent, 0), 0),
      case when v_counts then v_today else null end
    )
    returning id into v_attempt_id;
  exception when unique_violation then
    v_counts := false;
    v_points := 0;
    insert into public.user_challenge_attempts (
      user_id, challenge_id, submitted_answer, is_correct,
      hints_used, points_earned, time_spent_seconds, counted_for_day
    )
    values (
      v_uid, p_challenge_id, coalesce(p_answer, '{}'::jsonb), v_correct,
      v_hints_used, 0, greatest(coalesce(p_time_spent, 0), 0), null
    )
    returning id into v_attempt_id;
  end;

  -- Streak and points move only for a credited attempt.
  if v_counts then
    select * into v_streak from public.user_streaks s
    where s.user_id = v_uid for update;

    v_freezes := v_streak.streak_freezes;

    if v_streak.last_completed_date = v_today - 1 then
      v_new_current := v_streak.current_streak + 1;             -- unbroken chain
    elsif v_streak.last_completed_date = v_today - 2 and v_freezes > 0 then
      v_new_current := v_streak.current_streak + 1;             -- one day missed, freeze it
      v_freezes := v_freezes - 1;
      v_freeze_used := true;
    elsif v_streak.last_completed_date = v_today then
      v_new_current := v_streak.current_streak;                 -- defensive; credit was taken
    else
      v_new_current := 1;                                       -- first day, or chain broken
    end if;

    update public.user_streaks
      set current_streak      = v_new_current,
          longest_streak      = greatest(longest_streak, v_new_current),
          last_completed_date = v_today,
          streak_freezes      = v_freezes,
          total_completed     = total_completed + 1,
          updated_at          = now()
    where user_id = v_uid
    returning * into v_streak;

    update public.user_points
      set total_points = total_points + v_points, updated_at = now()
    where user_id = v_uid;
  else
    select * into v_streak from public.user_streaks s where s.user_id = v_uid;
  end if;

  select coalesce(jsonb_agg(to_jsonb(x)), '[]'::jsonb) into v_achievements
  from private.evaluate_achievements(v_uid) x;

  -- Safe to return now: the attempt is recorded and the credit is spent.
  select a.answer_data into v_answer_data
  from private.challenge_answers a where a.challenge_id = p_challenge_id;

  return jsonb_build_object(
    'attempt_id',       v_attempt_id,
    'is_correct',       v_correct,
    'counted_for_day',  case when v_counts then v_today else null end,
    'was_practice',     not v_counts,
    'points_earned',    v_points,
    'correct_answer',   v_answer_data,
    'explanation',      v_ch.explanation,
    'hints_used',       v_hints_used,
    'streak', jsonb_build_object(
      'current',        v_streak.current_streak,
      'longest',        v_streak.longest_streak,
      'freezes',        v_streak.streak_freezes,
      'freeze_used',    v_freeze_used,
      'total_completed',v_streak.total_completed
    ),
    'new_achievements', v_achievements,
    'total_points', (select pt.total_points from public.user_points pt where pt.user_id = v_uid)
  );
end;
$$;
