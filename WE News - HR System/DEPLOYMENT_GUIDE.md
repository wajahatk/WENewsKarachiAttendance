# Deploying WE News HR — Complete Beginner's Guide (100% Free)

You'll use three free services:

| Service | What it does | Cost |
|---|---|---|
| **GitHub** | Stores your code | Free |
| **Supabase** | Your database, login system, file storage | Free |
| **Vercel** | Hosts the live website (gives you a public URL) | Free |

No credit card is required for any of these on the free tier.

---

## Step 1 — Install Node.js (one-time)

1. Go to **https://nodejs.org** and download the **LTS** version.
2. Run the installer, click "Next" through all the defaults.
3. Close and reopen your terminal. Check it worked:
   ```bash
   node -v
   ```
   You should see something like `v20.x.x`.

---

## Step 2 — Create a free GitHub account and upload your code

1. Go to **https://github.com** → Sign up (free).
2. Once logged in, click the **+** icon (top right) → **New repository**.
3. Name it `we-news-hr` → keep it **Private** (recommended, since this handles employee data) → click **Create repository**.
4. GitHub will show you commands — instead, run these in your project folder:

   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git branch -M main
   git remote add origin https://github.com/YOUR-USERNAME/we-news-hr.git
   git push -u origin main
   ```

   Replace `YOUR-USERNAME` with your actual GitHub username. It'll ask you to log in the first time (a browser window will pop up — just approve it).

---

## Step 3 — Create your free Supabase project (your database)

1. Go to **https://supabase.com** → Sign up (free, "Continue with GitHub" is easiest).
2. Click **New Project**.
3. Fill in:
   - **Name**: `we-news-hr`
   - **Database Password**: click "Generate a password" and **save it somewhere** (a notes app is fine) — you won't need to type it manually, but keep it safe.
   - **Region**: pick the one closest to your office.
4. Click **Create new project** and wait ~2 minutes while it sets up.

### 3a. Turn on the location feature (PostGIS)

1. In the left sidebar, click **Database** → **Extensions**.
2. Search for `postgis` → toggle it **ON**.

### 3b. Set up all your tables (copy-paste, 7 times)

1. In the left sidebar, click **SQL Editor** → **New query**.
2. Open each file in your project's `supabase/migrations` folder, **in this exact order**:
   - `0001_extensions_and_enums.sql`
   - `0002_core_tables.sql`
   - `0003_functions_and_triggers.sql`
   - `0004_row_level_security.sql`
   - `0005_rpc_functions.sql`
   - `0006_realtime_and_seed.sql`
   - `0007_grants.sql`
3. For each one: open the file, **copy all the text**, paste it into the Supabase SQL Editor, click **Run** (bottom right), wait for the green "Success" message, then move to the next file.

   ⚠️ Do them **in order** — each one builds on the last.

### 3c. Grab your project's keys

1. Click the **⚙️ Settings** (gear icon) → **API**.
2. Keep this tab open — you'll need three values from it in Step 5:
   - **Project URL**
   - **anon / public key**
   - **service_role key** (click "Reveal" to see it)

### 3d. Turn off email confirmation (so your first login isn't blocked)

1. Go to **Authentication** → **Providers** → click **Email**.
2. Turn **OFF** "Confirm email".
3. Save.

   *(You can turn this back on later once real employees are using it, if you want email verification.)*

---

## Step 4 — Deploy to Vercel (this makes it a real, live website)

1. Go to **https://vercel.com** → Sign up (free) → choose **"Continue with GitHub"**.
2. Click **Add New...** → **Project**.
3. Find your `we-news-hr` repository in the list → click **Import**.
4. Before clicking Deploy, expand **Environment Variables** and add these four, one at a time (name on the left, value on the right):

   | Name | Value |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | the **Project URL** from Step 3c |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | the **anon / public key** from Step 3c |
   | `SUPABASE_SERVICE_ROLE_KEY` | the **service_role key** from Step 3c |
   | `NEXT_PUBLIC_APP_URL` | leave blank for now — you'll fill this in after step 5 |

5. Click **Deploy**. Wait 1–2 minutes.
6. When it's done, Vercel shows you a URL like `https://we-news-hr-xyz.vercel.app` — **that's your live app.**

### 4a. Fix the App URL

1. Copy your new `https://....vercel.app` URL.
2. In Vercel: **Settings** → **Environment Variables** → edit `NEXT_PUBLIC_APP_URL` → paste your URL → Save.
3. Go to **Deployments** tab → click the **⋯** menu on the latest deployment → **Redeploy**.

---

## Step 5 — Tell Supabase about your live URL

1. Back in Supabase: **Authentication** → **URL Configuration**.
2. Set **Site URL** to your Vercel URL (e.g. `https://we-news-hr-xyz.vercel.app`).
3. Save.

---

## Step 6 — Create your admin account

1. Open your live Vercel URL in a browser.
2. You'll land on the login page. There's no "sign up" button in the UI (this app is invite-based) — so create your first account directly in Supabase:
   - In Supabase: **Authentication** → **Users** → **Add user** → **Create new user**.
   - Enter your email and a password. Check **Auto Confirm User**.
3. Go back to your app's login page and sign in with that email/password.
4. **You are automatically the Admin** — the very first account created always becomes admin.

---

## Step 7 — Finish setup as Admin

1. **Admin → Locations** → **Add location**. Stand at your office (or use the map coordinates) and click "Use my current location", set your check-in radius (default 300m).
2. **Admin → Employees → Invite employee** to add your team — they'll get an email to set their password.
3. *(Optional)* **Admin → Shifts** to set custom working hours per person/department.

---

## Step 8 — Install it like an app on your phone

- **Android**: open the site in Chrome → tap the menu (⋮) → **"Add to Home screen" / "Install app"**.
- **iPhone**: open the site in Safari → tap the **Share** icon → **"Add to Home Screen"**.

It'll now behave like a normal app icon, no App Store needed.

---

## If something breaks

- **"Failed to fetch" / blank page** → double check the three Supabase keys in Vercel exactly match Step 3c (no extra spaces).
- **Can't sign in** → make sure "Confirm email" is OFF (Step 3d) or that you checked "Auto Confirm User" when creating the account.
- **Check-in button stays disabled** → you need to physically be within the office radius set in Step 7; check the office coordinates are correct in **Admin → Locations**.
- **SQL errors in Step 3b** → make sure you ran the files in order 1 → 7 and each said "Success" before moving to the next.
