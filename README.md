# Two Strangers BD

A modern, privacy-first, location-aware anonymous stranger chat platform inspired by the experience of meeting someone nearby — starting at **10 km** and gradually expanding across **Bangladesh**, **nearby countries**, and **worldwide**.

Built strictly with free & open-source tools (no paid APIs, no paid templates, no Next.js).

---

## Features Built

- **Modern Dark-First Design System** — Midnight navy & cyan/indigo palette, glassmorphism surfaces, `Space Grotesk` / `Inter` / `JetBrains Mono` typography, original SVG logo, responsive mobile drawer, and subtle Framer Motion transitions.
- **Anonymous Guest Access (No Forced Signup)** — Instant random, non-sequential guest aliases (`STR-...`). Server-issued opaque tokens are stored hashed with SHA-256 on the backend.
- **9-Stage Intelligent Location Matching** — `10 km → 25 km → 50 km → 100 km → 200 km → 500 km → Entire Bangladesh → Nearby Countries → Worldwide`. Uses **PostGIS** spherical distance math (`ST_DWithin` / `ST_Distance`) and atomic `FOR UPDATE SKIP LOCKED` locking in PostgreSQL.
- **Privacy-First Location Handling** — Explicit opt-in browser geolocation, city-level manual fallback (Khulna, Dhaka, Chattogram, Rajshahi, Sylhet, Barishal, Rangpur, Mymensingh + global cities), coordinate coarsening (~10 km), and private `user_locations` table locked by RLS.
- **Interactive 3D Earth Globe** — Lazy-loaded Three.js / `react-globe.gl` globe with auto-rotate toggle, zoom/reset camera, country filter, legend, k-anonymity (`k ≥ 3`) aggregated clusters, and automatic low-GPU SVG fallback.
- **Real-Time Chat Interface** — Message bubbles, timestamps, Enter/Shift+Enter, typing indicators, duration timer, connection indicator, built-in emoji picker, copy message, clear locally, confirm-before-leave modal, New Stranger, End, Report & Block.
- **Optional Accounts, Settings & History** — Email/password registration, guest-to-account conversion, profile editor, preferences, blocked users manager, registered-only chat history, and permanent account deletion.
- **Protected Admin & Moderation Dashboard** — Abuse reports queue, platform rate-limit & TTL settings, and operational audit logs.
- **Honest Development Mode** — Automatically activates when Supabase credentials are absent, clearly labeling sample metrics and simulated demo partners so nothing is ever misrepresented as live production users.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | React 18, TypeScript, Vite, Tailwind CSS, React Router, Framer Motion, Lucide React |
| 3D Globe | Three.js, `react-globe.gl` (lazy-loaded with SVG fallback) |
| State & Data | Zustand, TanStack Query, Zod validation |
| Backend | Supabase (PostgreSQL + PostGIS, Auth, Realtime, Deno Edge Functions) |
| Security | Row Level Security (RLS), Cloudflare Turnstile, SHA-256 token hashing, rate limiting |
| Testing | Vitest + jsdom |
| Hosting | Cloudflare Pages (free tier) + Supabase (free tier) |

---

## Local Setup (Windows 11 PowerShell)

> **PowerShell tip:** If Windows blocks `npm.ps1` with a script execution policy error, use `npm.cmd` (as shown below).

```powershell
# 1. Install dependencies
npm.cmd install

# 2. Create your local environment file (optional — app runs in Dev Mode without keys)
Copy-Item .env.example .env

# 3. Start the development server
npm.cmd run dev

# 4. Run automated unit tests
npm.cmd test

# 5. Type-check and build for production
npm.cmd run build
```

Open `http://localhost:5173` in your browser.

---

## Connecting Your Free Supabase Backend

When you are ready to switch from **Development Mode** to **Live Backend**:

1. Create a free account and project at [supabase.com](https://supabase.com).
2. In your Supabase Dashboard, open **SQL Editor** and run these three files in exact order:
   1. `supabase/migrations/0001_initial_schema.sql` (Creates PostGIS + all 13 tables + indexes + settings)
   2. `supabase/migrations/0002_rls_policies.sql` (Enables strict Row Level Security on every table)
   3. `supabase/migrations/0003_matchmaking_rpc.sql` (Atomic matchmaking RPC, privacy-safe globe RPC, cleanup function)
3. Copy your **Project URL** and **anon public key** from **Settings → API** into `.env`:
   > You can also run `supabase/tests/rls_security_checks.sql` in the SQL Editor to verify that RLS is enabled on all 13 tables, `user_locations` denies public reads, and sensitive RPCs are locked away from `anon`/`authenticated`.
   ```env
   VITE_SUPABASE_URL=https://your-project-ref.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-public-key
   ```
   > **Security warning:** NEVER put `SUPABASE_SERVICE_ROLE_KEY` or `TURNSTILE_SECRET_KEY` in `.env` or any `VITE_` variable! Those stay strictly in Supabase Edge Function secrets.
4. Deploy the Edge Functions (using Supabase CLI once installed):
   ```powershell
   supabase login
   supabase link --project-ref YOUR_PROJECT_REF
   supabase secrets set TURNSTILE_SECRET_KEY="your-secret-key" IP_HASH_SALT="your-random-long-salt" ALLOWED_ORIGIN="https://your-site.pages.dev"
   supabase functions deploy guest-session
   supabase functions deploy submit-location
   supabase functions deploy matchmake
   supabase functions deploy send-message
   supabase functions deploy chat-actions
   supabase functions deploy admin-actions
   supabase functions deploy delete-account
   ```
5. Optionally create a free **Cloudflare Turnstile** site key at [dash.cloudflare.com](https://dash.cloudflare.com) and add the public site key to `VITE_TURNSTILE_SITE_KEY`.

---

## Deploying to Cloudflare Pages (Free Tier)

1. Install Git (if not yet installed) and push this repository to a free GitHub repo.
2. In Cloudflare Dashboard → **Workers & Pages → Create → Pages → Connect to Git**.
3. Configure build settings:
   - **Framework preset:** Vite
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
4. Add `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and `VITE_TURNSTILE_SITE_KEY` as environment variables.

---

## Project Structure

```text
src/
  components/       # Brand logo, UI primitives, Layout, Globe, Chat, Auth helpers
  constants/        # Radius stages, BD/global regions, safety & emoji constants
  lib/              # Supabase client, Zod schemas, distance & formatting utilities
  pages/            # All 18 routed pages (Home, Matching, Chat, Globe, Account, Admin, Legal)
  services/         # dataService facade, devAdapter, supabaseAdapter, geolocation
  store/            # Zustand stores (session/auth + matchmaking/chat state machine)
  types/            # Shared TypeScript interfaces
  __tests__/        # Vitest unit tests
supabase/
  migrations/       # PostgreSQL + PostGIS schema, RLS policies, atomic RPCs
  functions/        # Deno Edge Functions (guest-session, submit-location, matchmake, send-message, delete-account)
```

---

## Free-Tier Notes & Honest Limits

- **Supabase Free Tier:** Pauses inactive projects after 7 days; includes generous Postgres, Auth, Realtime, and Edge Function quotas for early growth.
- **Browser GPS:** Client-side coordinates are always untrusted input and can be spoofed with VPNs or DevTools. Distance bands are helpful matching hints, not verified proof of physical location.
- **Scheduled Cleanup:** Schedule `SELECT public.cleanup_expired_data();` via Supabase `pg_cron` (or a free cron trigger) to purge expired guest sessions, locations, and ephemeral guest chats automatically.
- **Admin Promotion:** To promote your own registered user to `admin`, run inside Supabase SQL Editor (never from the frontend):
  ```sql
  UPDATE public.profiles SET role = 'admin' WHERE id = 'YOUR-AUTH-USER-UUID';
  ```
