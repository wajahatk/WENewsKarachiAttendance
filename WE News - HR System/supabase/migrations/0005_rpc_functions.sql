-- ═══════════════════════════════════════════════════════════════════════════
-- 0005_rpc_functions.sql
-- Server-side RPCs. Geofencing and device-binding decisions MUST be made
-- here, not trusted from the client — a modified client could otherwise
-- fake GPS coordinates or spoof a device id.
-- ═══════════════════════════════════════════════════════════════════════════

-- ── check_in ──────────────────────────────────────────────────────────────
create or replace function public.rpc_check_in(
  p_latitude double precision,
  p_longitude double precision,
  p_method public.attendance_method default 'auto'
)
returns public.attendance_logs
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_profile public.profiles;
  v_office public.office_locations;
  v_distance numeric;
  v_row public.attendance_logs;
  v_today date := (timezone('utc', now()))::date;
begin
  select * into v_profile from public.profiles where id = auth.uid();
  if v_profile.id is null then
    raise exception 'Profile not found';
  end if;
  if not v_profile.device_approved then
    raise exception 'Device not approved for this account';
  end if;

  select * into v_office from public.office_locations
   where id = v_profile.office_location_id and is_active = true;
  if v_office.id is null then
    raise exception 'No active office location assigned to this employee';
  end if;

  v_distance := public.distance_to_office(p_latitude, p_longitude, v_office.id);

  if p_method = 'auto' and v_distance > v_office.radius_meters then
    raise exception 'Outside geofence: %m from % (limit %m)',
      round(v_distance), v_office.name, v_office.radius_meters;
  end if;

  select * into v_row from public.attendance_logs
   where user_id = auth.uid() and work_date = v_today;

  if v_row.id is not null then
    if v_row.check_in_time is not null then
      raise exception 'Already checked in today at %', v_row.check_in_time;
    end if;
    update public.attendance_logs set
      check_in_time = now(),
      check_in_lat = p_latitude,
      check_in_lng = p_longitude,
      check_in_distance_m = v_distance,
      office_location_id = v_office.id,
      method = p_method
    where id = v_row.id
    returning * into v_row;
  else
    insert into public.attendance_logs (
      user_id, office_location_id, check_in_time, check_in_lat, check_in_lng,
      check_in_distance_m, method, work_date
    ) values (
      auth.uid(), v_office.id, now(), p_latitude, p_longitude,
      v_distance, p_method, v_today
    ) returning * into v_row;
  end if;

  return v_row;
end;
$$;

-- ── check_out ─────────────────────────────────────────────────────────────
create or replace function public.rpc_check_out(
  p_latitude double precision,
  p_longitude double precision,
  p_method public.attendance_method default 'auto'
)
returns public.attendance_logs
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_profile public.profiles;
  v_office public.office_locations;
  v_distance numeric;
  v_row public.attendance_logs;
  v_today date := (timezone('utc', now()))::date;
begin
  select * into v_profile from public.profiles where id = auth.uid();
  if v_profile.id is null then
    raise exception 'Profile not found';
  end if;

  select * into v_row from public.attendance_logs
   where user_id = auth.uid() and work_date = v_today;

  if v_row.id is null or v_row.check_in_time is null then
    raise exception 'No active check-in found for today';
  end if;
  if v_row.check_out_time is not null then
    raise exception 'Already checked out today at %', v_row.check_out_time;
  end if;

  select * into v_office from public.office_locations where id = v_row.office_location_id;
  if v_office.id is not null then
    v_distance := public.distance_to_office(p_latitude, p_longitude, v_office.id);
    if p_method = 'auto' and v_distance > v_office.radius_meters then
      raise exception 'Outside geofence: %m from % (limit %m)',
        round(v_distance), v_office.name, v_office.radius_meters;
    end if;
  end if;

  update public.attendance_logs set
    check_out_time = now(),
    check_out_lat = p_latitude,
    check_out_lng = p_longitude,
    check_out_distance_m = v_distance
  where id = v_row.id
  returning * into v_row;

  return v_row;
end;
$$;

-- ── device verification / binding ────────────────────────────────────────
-- Called right after a successful Supabase Auth sign-in. Narrow, audited
-- path for the one self-service mutation employees are allowed to make to
-- their own device_approved/active_device_id — everything else routes
-- through the admin approval center.
create or replace function public.rpc_verify_device(
  p_device_id text,
  p_device_info jsonb default '{}'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_profile public.profiles;
  v_existing_request public.device_bind_requests;
begin
  select * into v_profile from public.profiles where id = auth.uid();
  if v_profile.id is null then
    raise exception 'Profile not found';
  end if;

  -- first login ever: bind this device automatically
  if v_profile.active_device_id is null then
    update public.profiles
       set active_device_id = p_device_id,
           device_info = p_device_info,
           device_approved = true
     where id = auth.uid();
    return jsonb_build_object('status', 'approved', 'first_bind', true);
  end if;

  -- known, approved device
  if v_profile.active_device_id = p_device_id and v_profile.device_approved then
    return jsonb_build_object('status', 'approved', 'first_bind', false);
  end if;

  -- unrecognized device: raise (or return existing) a pending request
  select * into v_existing_request from public.device_bind_requests
   where user_id = auth.uid() and new_device_id = p_device_id and status = 'pending'
   limit 1;

  if v_existing_request.id is null then
    insert into public.device_bind_requests (user_id, new_device_id, previous_device_id, device_info)
    values (auth.uid(), p_device_id, v_profile.active_device_id, p_device_info)
    returning * into v_existing_request;
  end if;

  return jsonb_build_object('status', 'pending_approval', 'request_id', v_existing_request.id);
end;
$$;

-- ── admin: approve/reject device bind request ────────────────────────────
create or replace function public.rpc_review_device_bind(
  p_request_id uuid,
  p_approve boolean
)
returns public.device_bind_requests
language plpgsql
security definer
set search_path = public
as $$
declare
  v_request public.device_bind_requests;
begin
  if not public.is_admin() then
    raise exception 'Only admins can review device bind requests';
  end if;

  select * into v_request from public.device_bind_requests where id = p_request_id;
  if v_request.id is null then
    raise exception 'Request not found';
  end if;
  if v_request.status <> 'pending' then
    raise exception 'Request already %', v_request.status;
  end if;

  if p_approve then
    update public.profiles
       set active_device_id = v_request.new_device_id,
           device_info = v_request.device_info,
           device_approved = true
     where id = v_request.user_id;
  end if;

  update public.device_bind_requests
     set status = case when p_approve then 'approved' else 'rejected' end,
         reviewed_by = auth.uid(),
         reviewed_at = now()
   where id = p_request_id
   returning * into v_request;

  return v_request;
end;
$$;

-- ── admin: review manual time-correction request ─────────────────────────
create or replace function public.rpc_review_manual_check(
  p_request_id uuid,
  p_approve boolean,
  p_note text default null
)
returns public.manual_check_requests
language plpgsql
security definer
set search_path = public
as $$
declare
  v_request public.manual_check_requests;
begin
  if not public.is_admin() then
    raise exception 'Only admins can review manual check requests';
  end if;

  select * into v_request from public.manual_check_requests where id = p_request_id;
  if v_request.id is null then
    raise exception 'Request not found';
  end if;
  if v_request.status <> 'pending' then
    raise exception 'Request already %', v_request.status;
  end if;

  if p_approve then
    insert into public.attendance_logs (user_id, check_in_time, check_out_time, method, work_date)
    values (v_request.user_id, v_request.requested_in, v_request.requested_out, 'manual', v_request.work_date)
    on conflict (user_id, work_date) do update
      set check_in_time = coalesce(excluded.check_in_time, public.attendance_logs.check_in_time),
          check_out_time = coalesce(excluded.check_out_time, public.attendance_logs.check_out_time),
          method = 'manual';
  end if;

  update public.manual_check_requests
     set status = case when p_approve then 'approved' else 'rejected' end,
         reviewed_by = auth.uid(),
         reviewed_at = now(),
         review_note = p_note
   where id = p_request_id
   returning * into v_request;

  return v_request;
end;
$$;

-- ── admin: review leave request ──────────────────────────────────────────
-- Approving marks each day in range as 'on_leave' in attendance_logs so the
-- employee calendar renders it blue without a separate join at read time.
create or replace function public.rpc_review_leave(
  p_request_id uuid,
  p_approve boolean,
  p_note text default null
)
returns public.leave_requests
language plpgsql
security definer
set search_path = public
as $$
declare
  v_request public.leave_requests;
  v_day date;
begin
  if not public.is_admin() then
    raise exception 'Only admins can review leave requests';
  end if;

  select * into v_request from public.leave_requests where id = p_request_id;
  if v_request.id is null then
    raise exception 'Request not found';
  end if;
  if v_request.status <> 'pending' then
    raise exception 'Request already %', v_request.status;
  end if;

  if p_approve then
    v_day := v_request.start_date;
    while v_day <= v_request.end_date loop
      insert into public.attendance_logs (user_id, work_date, status, method)
      values (v_request.user_id, v_day, 'on_leave', 'manual')
      on conflict (user_id, work_date) do update
        set status = 'on_leave';
      v_day := v_day + interval '1 day';
    end loop;
  end if;

  update public.leave_requests
     set status = case when p_approve then 'approved' else 'rejected' end,
         reviewed_by = auth.uid(),
         reviewed_at = now(),
         review_note = p_note
   where id = p_request_id
   returning * into v_request;

  return v_request;
end;
$$;

-- ── live location upsert (called from the geolocation watch/sync worker) ──
create or replace function public.rpc_update_live_location(
  p_latitude double precision,
  p_longitude double precision,
  p_accuracy_m numeric default null
)
returns public.live_locations
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_profile public.profiles;
  v_distance numeric;
  v_row public.live_locations;
begin
  select * into v_profile from public.profiles where id = auth.uid();
  if v_profile.office_location_id is not null then
    v_distance := public.distance_to_office(p_latitude, p_longitude, v_profile.office_location_id);
  end if;

  insert into public.live_locations (user_id, latitude, longitude, accuracy_m, distance_m, is_within_geofence, recorded_at)
  values (
    auth.uid(), p_latitude, p_longitude, p_accuracy_m, v_distance,
    coalesce(v_distance <= (select radius_meters from public.office_locations where id = v_profile.office_location_id), false),
    now()
  )
  on conflict (user_id) do update set
    latitude = excluded.latitude,
    longitude = excluded.longitude,
    accuracy_m = excluded.accuracy_m,
    distance_m = excluded.distance_m,
    is_within_geofence = excluded.is_within_geofence,
    recorded_at = excluded.recorded_at
  returning * into v_row;

  return v_row;
end;
$$;
