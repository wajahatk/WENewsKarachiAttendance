-- ═══════════════════════════════════════════════════════════════════════════
-- 0003_functions_and_triggers.sql
-- Auth provisioning, updated_at bookkeeping, geofence distance check,
-- and attendance hours/status calculation.
-- ═══════════════════════════════════════════════════════════════════════════

-- ── updated_at bookkeeping ───────────────────────────────────────────────
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger trg_profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger trg_office_locations_updated_at before update on public.office_locations
  for each row execute function public.set_updated_at();
create trigger trg_shifts_updated_at before update on public.shifts
  for each row execute function public.set_updated_at();
create trigger trg_attendance_logs_updated_at before update on public.attendance_logs
  for each row execute function public.set_updated_at();

-- ── new auth user → profile row ──────────────────────────────────────────
-- The first user ever created becomes admin automatically so there's always
-- someone who can approve device requests; every subsequent signup is an
-- employee pending admin setup (designation/department/office assignment).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  existing_count integer;
begin
  select count(*) into existing_count from public.profiles;

  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    case when existing_count = 0 then 'admin' else 'employee' end
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ── geofence distance helper ─────────────────────────────────────────────
-- Returns distance in meters between an arbitrary point and an office.
create or replace function public.distance_to_office(
  p_latitude double precision,
  p_longitude double precision,
  p_office_id uuid
)
returns numeric
language sql
stable
as $$
  select st_distance(
    geography(st_setsrid(st_makepoint(p_longitude, p_latitude), 4326)),
    ol.geog
  )::numeric
  from public.office_locations ol
  where ol.id = p_office_id;
$$;

-- ── attendance hours + status calculation ────────────────────────────────
-- Recomputes total_hours/overtime/under_hours/status whenever check_out_time
-- is set or a row is updated. required_hours/grace comes from the user's
-- active shift, defaulting to 8h/09:00 if none is assigned.
create or replace function public.calculate_attendance_metrics()
returns trigger
language plpgsql
as $$
declare
  v_required_hours numeric(4,2) := 8.00;
  v_grace_minutes integer := 10;
  v_shift_start time := '09:00';
  v_shift record;
begin
  select s.required_hours, s.grace_minutes, s.start_time
    into v_shift
    from public.shifts s
   where s.user_id = new.user_id
     and s.is_active = true
   order by s.created_at desc
   limit 1;

  if found then
    v_required_hours := v_shift.required_hours;
    v_grace_minutes := v_shift.grace_minutes;
    v_shift_start := v_shift.start_time;
  end if;

  if new.check_in_time is not null and new.check_out_time is not null then
    new.total_hours := round(
      extract(epoch from (new.check_out_time - new.check_in_time)) / 3600.0, 2
    );
    new.overtime_hours := greatest(new.total_hours - v_required_hours, 0);
    new.under_hours := greatest(v_required_hours - new.total_hours, 0);

    if new.check_in_time::time > (v_shift_start + (v_grace_minutes || ' minutes')::interval) then
      new.status := 'late';
    elsif new.total_hours < v_required_hours then
      new.status := 'incomplete';
    else
      new.status := 'present';
    end if;
  elsif new.check_in_time is not null then
    new.total_hours := null;
    new.status := case
      when new.check_in_time::time > (v_shift_start + (v_grace_minutes || ' minutes')::interval)
      then 'late' else 'incomplete'
    end;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_attendance_metrics on public.attendance_logs;
create trigger trg_attendance_metrics
  before insert or update of check_in_time, check_out_time on public.attendance_logs
  for each row execute function public.calculate_attendance_metrics();
