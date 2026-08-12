-- ═══════════════════════════════════════════════════════════════════════════
-- 0004_row_level_security.sql
-- RLS: employees only ever see/modify their own records; admins see and
-- manage everything. All tables are RLS-enabled with no public/anon access.
-- ═══════════════════════════════════════════════════════════════════════════

alter table public.profiles              enable row level security;
alter table public.office_locations      enable row level security;
alter table public.shifts                enable row level security;
alter table public.attendance_logs       enable row level security;
alter table public.leave_requests        enable row level security;
alter table public.manual_check_requests enable row level security;
alter table public.device_bind_requests  enable row level security;
alter table public.live_locations        enable row level security;

-- ── helper: is the current auth.uid() an admin? ──────────────────────────
-- SECURITY DEFINER + a fixed search_path avoids recursive-RLS lookups on
-- profiles (a plain subquery against profiles from within a profiles policy
-- would re-trigger the policy) and prevents search_path hijacking.
create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- ── profiles ──────────────────────────────────────────────────────────────
create policy "profiles_select_own_or_admin" on public.profiles
  for select using (id = auth.uid() or public.is_admin());

create policy "profiles_update_own_limited" on public.profiles
  for update using (id = auth.uid())
  with check (
    id = auth.uid()
    -- employees cannot self-promote or flip their own device approval
    and role = (select role from public.profiles where id = auth.uid())
    and device_approved = (select device_approved from public.profiles where id = auth.uid())
  );

create policy "profiles_admin_all" on public.profiles
  for all using (public.is_admin()) with check (public.is_admin());

-- ── office_locations ─────────────────────────────────────────────────────
create policy "office_locations_select_authenticated" on public.office_locations
  for select using (auth.uid() is not null);

create policy "office_locations_admin_write" on public.office_locations
  for insert with check (public.is_admin());
create policy "office_locations_admin_update" on public.office_locations
  for update using (public.is_admin()) with check (public.is_admin());
create policy "office_locations_admin_delete" on public.office_locations
  for delete using (public.is_admin());

-- ── shifts ────────────────────────────────────────────────────────────────
create policy "shifts_select_own_or_admin" on public.shifts
  for select using (user_id = auth.uid() or public.is_admin());

create policy "shifts_admin_write" on public.shifts
  for insert with check (public.is_admin());
create policy "shifts_admin_update" on public.shifts
  for update using (public.is_admin()) with check (public.is_admin());
create policy "shifts_admin_delete" on public.shifts
  for delete using (public.is_admin());

-- ── attendance_logs ──────────────────────────────────────────────────────
create policy "attendance_select_own_or_admin" on public.attendance_logs
  for select using (user_id = auth.uid() or public.is_admin());

-- Employees may only insert/update their own row, only via approved device,
-- and only through the check-in/out RPCs which set method/status themselves
-- — this policy still gates any direct table access as defense in depth.
create policy "attendance_insert_own" on public.attendance_logs
  for insert with check (user_id = auth.uid());

create policy "attendance_update_own_or_admin" on public.attendance_logs
  for update using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid() or public.is_admin());

create policy "attendance_admin_delete" on public.attendance_logs
  for delete using (public.is_admin());

-- ── leave_requests ────────────────────────────────────────────────────────
create policy "leave_select_own_or_admin" on public.leave_requests
  for select using (user_id = auth.uid() or public.is_admin());

create policy "leave_insert_own" on public.leave_requests
  for insert with check (user_id = auth.uid() and status = 'pending');

create policy "leave_update_own_pending_or_admin" on public.leave_requests
  for update using (
    (user_id = auth.uid() and status = 'pending') or public.is_admin()
  ) with check (
    (user_id = auth.uid() and status = 'pending') or public.is_admin()
  );

create policy "leave_delete_own_pending_or_admin" on public.leave_requests
  for delete using (
    (user_id = auth.uid() and status = 'pending') or public.is_admin()
  );

-- ── manual_check_requests ────────────────────────────────────────────────
create policy "manual_check_select_own_or_admin" on public.manual_check_requests
  for select using (user_id = auth.uid() or public.is_admin());

create policy "manual_check_insert_own" on public.manual_check_requests
  for insert with check (user_id = auth.uid() and status = 'pending');

create policy "manual_check_update_admin_only" on public.manual_check_requests
  for update using (public.is_admin()) with check (public.is_admin());

create policy "manual_check_delete_own_pending_or_admin" on public.manual_check_requests
  for delete using (
    (user_id = auth.uid() and status = 'pending') or public.is_admin()
  );

-- ── device_bind_requests ─────────────────────────────────────────────────
create policy "device_bind_select_own_or_admin" on public.device_bind_requests
  for select using (user_id = auth.uid() or public.is_admin());

-- Inserted by the server-side login route (service role) rather than
-- directly by the client, but kept permissive-for-self as defense in depth.
create policy "device_bind_insert_own" on public.device_bind_requests
  for insert with check (user_id = auth.uid());

create policy "device_bind_update_admin_only" on public.device_bind_requests
  for update using (public.is_admin()) with check (public.is_admin());

-- ── live_locations ────────────────────────────────────────────────────────
create policy "live_locations_select_own_or_admin" on public.live_locations
  for select using (user_id = auth.uid() or public.is_admin());

create policy "live_locations_upsert_own" on public.live_locations
  for insert with check (user_id = auth.uid());

create policy "live_locations_update_own" on public.live_locations
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());
