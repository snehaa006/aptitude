-- =============================================================================
-- 0002  row level security, and the server-side challenge engine
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Helpers. SECURITY DEFINER so they can be used inside policies without
-- recursing through RLS. search_path is pinned to defeat search-path attacks.
-- ---------------------------------------------------------------------------

-- The calling user's current calendar date, in their own timezone.
create or replace function public.user_today()
returns date
language sql
stable
security definer
set search_path = ''
as $$
  select (now() at time zone coalesce(
    (select p.timezone from public.profiles p where p.id = auth.uid()),
    'UTC'
  ))::date;
$$;

comment on function public.user_today is
  'Authoritative "today" for the calling user. Streaks and daily unlocks use this, never a client clock.';

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select p.is_admin from public.profiles p where p.id = auth.uid()),
    false
  );
$$;

-- ---------------------------------------------------------------------------
-- New user bootstrap
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, name, email, timezone)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'name', ''),
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'timezone', 'UTC')
  )
  on conflict (id) do nothing;

  insert into public.user_streaks (user_id) values (new.id) on conflict do nothing;
  insert into public.user_points  (user_id) values (new.id) on conflict do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Keep updated_at honest.
create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_touch   before update on public.profiles   for each row execute function public.touch_updated_at();
create trigger challenges_touch before update on public.challenges for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table public.profiles                enable row level security;
alter table public.challenge_categories    enable row level security;
alter table public.challenges              enable row level security;
alter table public.user_challenge_attempts enable row level security;
alter table public.user_streaks            enable row level security;
alter table public.user_points             enable row level security;
alter table public.achievements            enable row level security;
alter table public.user_achievements       enable row level security;

-- profiles: a user sees and edits only their own row; admins read all.
create policy profiles_select_own on public.profiles
  for select to authenticated using (id = auth.uid() or public.is_admin());

create policy profiles_update_own on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- is_admin is not in the writable column grant below, so a user cannot
-- promote themselves even though they may update their own row.

-- reference data: readable by any signed-in user, written by admins only.
create policy categories_read on public.challenge_categories
  for select to authenticated using (true);
create policy categories_admin_write on public.challenge_categories
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy achievements_read on public.achievements
  for select to authenticated using (true);
create policy achievements_admin_write on public.achievements
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- challenges: published, and only once their scheduled date has arrived in the
-- user's own timezone. This is what stops anyone fetching tomorrow's challenge.
create policy challenges_read_released on public.challenges
  for select to authenticated using (
    status = 'published'
    and scheduled_date is not null
    and scheduled_date <= public.user_today()
  );

create policy challenges_admin_all on public.challenges
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- own progress rows: read only. Every write goes through the engine functions.
create policy attempts_select_own on public.user_challenge_attempts
  for select to authenticated using (user_id = auth.uid() or public.is_admin());

create policy streaks_select_own on public.user_streaks
  for select to authenticated using (user_id = auth.uid() or public.is_admin());

create policy points_select_own on public.user_points
  for select to authenticated using (user_id = auth.uid() or public.is_admin());

create policy user_achievements_select_own on public.user_achievements
  for select to authenticated using (user_id = auth.uid() or public.is_admin());

-- ---------------------------------------------------------------------------
-- Column and table grants
-- ---------------------------------------------------------------------------
revoke all on all tables in schema public from anon, authenticated;

grant select on public.challenge_categories, public.achievements, public.challenges to authenticated;
grant select on public.user_challenge_attempts, public.user_streaks,
                public.user_points, public.user_achievements to authenticated;
grant select on public.profiles to authenticated;

-- A user may edit these profile fields and no others. is_admin is absent on purpose.
grant update (name, selected_level, timezone, age_group, occupation, onboarded_at)
  on public.profiles to authenticated;

-- Admins author content through the API; everyone else goes through functions.
grant insert, update, delete on public.challenges, public.challenge_categories,
                                public.achievements to authenticated;

-- Nobody but the definer functions may write progress rows.
revoke insert, update, delete on public.user_challenge_attempts, public.user_streaks,
                                 public.user_points, public.user_achievements
  from anon, authenticated;
