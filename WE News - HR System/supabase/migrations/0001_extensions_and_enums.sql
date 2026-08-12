-- ═══════════════════════════════════════════════════════════════════════════
-- 0001_extensions_and_enums.sql
-- Extensions + enum types shared across the schema.
-- ═══════════════════════════════════════════════════════════════════════════

create extension if not exists "pgcrypto";   -- gen_random_uuid()
create extension if not exists "postgis";    -- geography type + distance calc for geofencing

do $$ begin
  create type public.user_role as enum ('admin', 'employee');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.attendance_method as enum ('auto', 'manual');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.attendance_status as enum ('present', 'incomplete', 'late', 'absent', 'on_leave');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.leave_type as enum ('paid', 'unpaid', 'sick', 'casual');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.request_status as enum ('pending', 'approved', 'rejected');
exception when duplicate_object then null; end $$;
