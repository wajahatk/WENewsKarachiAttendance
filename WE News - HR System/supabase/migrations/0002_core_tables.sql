-- ═══════════════════════════════════════════════════════════════════════════
-- 0002_core_tables.sql
-- Core tables: profiles, office_locations, shifts, attendance_logs,
-- leave_requests, manual_check_requests, device_bind_requests.
-- ═══════════════════════════════════════════════════════════════════════════

-- ── office_locations ─────────────────────────────────────────────────────
-- Created before profiles since profiles.office_location_id references it.
create table if not exists public.office_locations (
  id             uuid primary key default gen_random_uuid(),
  name           text not null,
  address        text,
  latitude       double precision not null,
  longitude      double precision not null,
  geog           geography(point, 4326) generated always as (
                   geography(st_setsrid(st_makepoint(longitude, latitude), 4326))
                 ) stored,
  radius_meters  integer not null default 300,
  is_active      boolean not null default true,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create index if not exists office_locations_geog_idx on public.office_locations using gist (geog);

-- ── profiles ──────────────────────────────────────────────────────────────
-- One row per auth.users row (1:1), created by the handle_new_user trigger.
create table if not exists public.profiles (
  id                  uuid primary key references auth.users (id) on delete cascade,
  email               text not null unique,
  full_name           text not null default '',
  photo_url           text,
  role                public.user_role not null default 'employee',
  designation         text,
  department          text,
  office_location_id  uuid references public.office_locations (id) on delete set null,
  active_device_id    text,
  device_info         jsonb,
  device_approved     boolean not null default false,
  is_active           boolean not null default true,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create index if not exists profiles_role_idx on public.profiles (role);
create index if not exists profiles_office_idx on public.profiles (office_location_id);

-- ── shifts ────────────────────────────────────────────────────────────────
-- start_time/end_time stored as time-of-day; work_days is an int[] of ISO
-- weekdays (1 = Monday .. 7 = Sunday). A null user_id row acts as a
-- department-wide default template.
create table if not exists public.shifts (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid references public.profiles (id) on delete cascade,
  department   text,
  name         text not null default 'Default Shift',
  start_time   time not null default '09:00',
  end_time     time not null default '17:00',
  work_days    integer[] not null default '{1,2,3,4,5}',
  required_hours numeric(4,2) not null default 8.00,
  grace_minutes  integer not null default 10,
  is_active    boolean not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  constraint shifts_scope_check check (user_id is not null or department is not null)
);

create index if not exists shifts_user_idx on public.shifts (user_id);

-- ── attendance_logs ──────────────────────────────────────────────────────
create table if not exists public.attendance_logs (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references public.profiles (id) on delete cascade,
  shift_id          uuid references public.shifts (id) on delete set null,
  office_location_id uuid references public.office_locations (id) on delete set null,
  check_in_time     timestamptz,
  check_in_lat      double precision,
  check_in_lng      double precision,
  check_in_distance_m numeric(8,2),
  check_out_time    timestamptz,
  check_out_lat     double precision,
  check_out_lng     double precision,
  check_out_distance_m numeric(8,2),
  method            public.attendance_method not null default 'auto',
  status            public.attendance_status not null default 'incomplete',
  total_hours       numeric(5,2),
  overtime_hours    numeric(5,2) not null default 0,
  under_hours       numeric(5,2) not null default 0,
  work_date         date not null default (timezone('utc', now()))::date,
  notes             text,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  constraint attendance_one_per_user_per_day unique (user_id, work_date)
);

create index if not exists attendance_user_date_idx on public.attendance_logs (user_id, work_date desc);
create index if not exists attendance_status_idx on public.attendance_logs (status);

-- ── leave_requests ────────────────────────────────────────────────────────
create table if not exists public.leave_requests (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references public.profiles (id) on delete cascade,
  leave_type   public.leave_type not null,
  start_date   date not null,
  end_date     date not null,
  reason       text not null,
  status       public.request_status not null default 'pending',
  reviewed_by  uuid references public.profiles (id) on delete set null,
  reviewed_at  timestamptz,
  review_note  text,
  created_at   timestamptz not null default now(),
  constraint leave_dates_check check (end_date >= start_date)
);

create index if not exists leave_requests_user_idx on public.leave_requests (user_id);
create index if not exists leave_requests_status_idx on public.leave_requests (status);

-- ── manual_check_requests ────────────────────────────────────────────────
-- Employee-submitted corrections to a check-in/out time, subject to admin review.
create table if not exists public.manual_check_requests (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references public.profiles (id) on delete cascade,
  attendance_log_id uuid references public.attendance_logs (id) on delete set null,
  work_date       date not null,
  requested_in    timestamptz,
  requested_out   timestamptz,
  reason          text not null,
  status          public.request_status not null default 'pending',
  reviewed_by     uuid references public.profiles (id) on delete set null,
  reviewed_at     timestamptz,
  review_note     text,
  created_at      timestamptz not null default now()
);

create index if not exists manual_check_user_idx on public.manual_check_requests (user_id);
create index if not exists manual_check_status_idx on public.manual_check_requests (status);

-- ── device_bind_requests ─────────────────────────────────────────────────
-- Raised automatically when a user attempts to log in from a device whose
-- fingerprint doesn't match profiles.active_device_id.
create table if not exists public.device_bind_requests (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references public.profiles (id) on delete cascade,
  new_device_id   text not null,
  previous_device_id text,
  device_info     jsonb,
  status          public.request_status not null default 'pending',
  reviewed_by     uuid references public.profiles (id) on delete set null,
  reviewed_at     timestamptz,
  created_at      timestamptz not null default now()
);

create index if not exists device_bind_user_idx on public.device_bind_requests (user_id);
create index if not exists device_bind_status_idx on public.device_bind_requests (status);

-- ── live_locations ────────────────────────────────────────────────────────
-- Rolling "last known position" per user for the admin live map. Overwritten
-- (not appended) by the client's watchPosition callback via upsert.
create table if not exists public.live_locations (
  user_id      uuid primary key references public.profiles (id) on delete cascade,
  latitude     double precision not null,
  longitude    double precision not null,
  accuracy_m   numeric(8,2),
  is_within_geofence boolean not null default false,
  distance_m   numeric(8,2),
  recorded_at  timestamptz not null default now()
);
