-- ═══════════════════════════════════════════════════════════════════════════
-- 0006_realtime_and_seed.sql
-- Realtime publication (for the admin live map / status grid) + minimal
-- seed data so a fresh project has one office to assign employees to.
-- ═══════════════════════════════════════════════════════════════════════════

-- Realtime: admin dashboard subscribes to these for live updates.
alter publication supabase_realtime add table public.live_locations;
alter publication supabase_realtime add table public.attendance_logs;
alter publication supabase_realtime add table public.device_bind_requests;
alter publication supabase_realtime add table public.leave_requests;
alter publication supabase_realtime add table public.manual_check_requests;

-- Seed: one default office. Edit lat/lng/radius from the admin Settings UI,
-- or update this row directly before running in production.
insert into public.office_locations (name, address, latitude, longitude, radius_meters)
values ('Head Office', 'Update this address in Admin → Locations', 24.8607, 67.0011, 300)
on conflict do nothing;
