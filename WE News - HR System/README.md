# WE News HR — Attendance PWA

Location-fenced employee attendance tracking, shift management and
workforce reporting. Next.js 14 (App Router, TypeScript) + Supabase
(Postgres, Auth, RLS, Realtime) + Tailwind/shadcn-style UI, deployable
entirely on free tiers (Vercel + Supabase).

## What's included

- **PWA**: installable on iOS/Android home screens, offline app-shell
  caching, Background Sync for offline check-in/out, best-effort Periodic
  Background Sync for live-location pings.
- **Device binding**: one approved device per employee, enforced
  server-side; a new device raises an admin approval request instead of
  silently logging in.
- **Geofencing**: check-in/out is gated both client-side (live distance
  widget, disabled button) and server-side (Postgres/PostGIS distance
  check inside the RPC — the client can't fake its way past this).
- **Employee portal**: profile header with live shift timer, 8h goal ring,
  live office-distance widget, GPS-gated check-in/out, manual time
  correction requests, leave applications, color-coded attendance calendar.
- **Admin dashboard**: live workforce radar + status grid, a unified
  approval center (devices / corrections / leave), employee management
  with invite-by-email, shift management, office/geofence management, and
  a report builder with PDF/Excel export.
- **Database**: full schema + Row Level Security policies + SECURITY
  DEFINER RPCs for every privileged operation (see `supabase/migrations`).

## 1. Create the Supabase project

1. Create a free project at [supabase.com](https://supabase.com).
2. In **Database → Extensions**, enable **postgis** (used for accurate
   geofence distance calculations). `pgcrypto` is enabled by default.
3. Open **SQL Editor** and run each file in `supabase/migrations/` **in
   order** (0001 → 0006). If you have the Supabase CLI linked instead, run:

   ```bash
   supabase link --project-ref YOUR_PROJECT_REF
   supabase db push
   ```

4. In **Authentication → Providers**, keep Email enabled. Optionally
   disable "Confirm email" during setup so your first admin login isn't
   blocked on inbox delivery (re-enable it before going live).
5. In **Authentication → URL Configuration**, set the Site URL to your
   deployed URL (or `http://localhost:3000` while developing).

The **first user who ever signs up becomes admin automatically**
(`handle_new_user()` in `0003_functions_and_triggers.sql`) — every
subsequent signup is an employee pending setup (designation, department,
office assignment) from the admin Employees page.

## 2. Configure environment variables

```bash
cp .env.example .env.local
```

Fill in from **Project Settings → API**:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` — server-only, used by `/api/admin/invite-employee`
  to create auth users. Never expose this to the client.
- `NEXT_PUBLIC_APP_URL` — `http://localhost:3000` locally, your Vercel URL in production.

## 3. Install and run

```bash
npm install
npm run dev
```

Open `http://localhost:3000`, sign up your first account (it becomes
admin), sign in — the first-login device binding happens automatically.

Generate the PWA icon set once (see `public/icons/README.md`):

```bash
npx pwa-asset-generator public/icons/icon.svg public/icons --background "#0f172a" --icon-only --favicon --maskable
```

## 4. First-time admin setup

1. Sign in as the auto-provisioned admin.
2. **Admin → Locations**: add your office (use "Use my current location"
   while standing there, or enter lat/lng manually) and set the geofence
   radius (default 300m).
3. **Admin → Employees → Invite employee**: sends a Supabase auth
   invite email. After they set a password and sign in, edit their profile
   to assign designation, department, and office location.
4. **Admin → Shifts**: optionally set custom hours per employee/department
   (defaults to 09:00–17:00, 8h required, 10min grace if none is set).
5. Employees can now check in from the mobile PWA once within the
   geofence.

## 5. Deploy (free tier)

**Vercel:**

```bash
npm i -g vercel
vercel
```

Add the same environment variables in the Vercel project settings, then
update `NEXT_PUBLIC_APP_URL` and the Supabase Auth Site URL to the
deployed domain.

**Netlify/Render** work equivalently — set the build command to
`npm run build`, output is the standard Next.js server output (both
support Next.js SSR on their free tiers).

## 6. Installing the PWA

- **Android (Chrome)**: visit the site → menu → "Install app" / "Add to
  Home screen". Background/periodic sync for live location works here.
- **iOS (Safari)**: Share sheet → "Add to Home Screen". iOS ignores
  Background Sync and Periodic Background Sync entirely — this is why the
  app never relies on those alone: the manual GPS-gated check-in/out
  button is the guaranteed path on every platform, and background sync is
  a progressive enhancement on top.

## Project structure

```
src/
  app/
    login/                  sign-in + device-pending screen
    employee/                employee portal (dashboard, history, leave)
    admin/                    admin dashboard (overview, approvals, employees, shifts, locations, reports)
    api/attendance/sync/       same-origin endpoint the SW intercepts for offline queuing
    api/admin/invite-employee/  service-role employee invite endpoint
  components/
    ui/                       shadcn-style Radix primitives
    employee/, admin/, auth/, pwa/
  hooks/                     data hooks (attendance, geofence, workforce overview, approval queues, …)
  lib/
    supabase/                 browser/server/middleware Supabase clients
    geolocation.ts            haversine distance, bearing, watchPosition wrapper
    device-fingerprint.ts     device id + coarse device info for admin display
    export/                    PDF (jsPDF) and Excel (SheetJS) report generators
  worker/service-worker.js  custom injectManifest service worker (offline cache, Background Sync, push)
supabase/migrations/         schema, RLS policies, RPC functions, realtime + seed
```

## Security notes

- Every table has RLS enabled; employees can only read/write their own
  rows, admins bypass via an `is_admin()` SECURITY DEFINER helper.
- Geofence and device-binding decisions are made **server-side** inside
  Postgres RPCs (`rpc_check_in`, `rpc_check_out`, `rpc_verify_device`) —
  the client-side distance widget is UX only, not the enforcement point.
- `SUPABASE_SERVICE_ROLE_KEY` is only ever read in server-only files
  (`src/lib/supabase/server.ts`, the two route handlers under `src/app/api`)
  and is never bundled into client JS.
