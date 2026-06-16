# Nomichi Trip Desk

The tool the Nomichi team would use on Monday morning. A traveller sends a trip
enquiry from a public page, and the team works it from first contact to a
confirmed seat, all in one place.

> Travel that finds you.

**Live app:** _add your Vercel URL here_
**Admin login:** _add the email and password you created (see "Create your admin account" below)_

---

## What this is

Three connected parts, plus a small dashboard and one AI feature.

1. **Public enquiry page** (`/`) — a clean, mobile-first page that lists the
   live open trips and takes an enquiry. Trips are read from the database, so a
   trip created in admin shows up here automatically. The form validates name,
   phone, email, trip, group type, preferred month, and a free-text "what are
   you hoping this trip feels like". It handles the empty, error and success
   states.

2. **Team admin / mini-CRM** (`/admin`) — a real login, then:
   - **Lead list** with search (name, email, phone) and filters by status, trip
     and owner. Filters live in the URL, so a view is shareable.
   - **Lead detail** showing everything the traveller sent, a one-click pipeline
     (`New → Contacted → Qualified → Vibe check sent → Confirmed`, with
     `Not a fit` as the exit), a timestamped **call log**, an **owner**
     assignment, an automatic **activity timeline**, and the AI panel.

3. **Trips CMS** (`/admin/trips`) — create and edit trips without touching code.
   Open trips appear on the public page, closed trips do not.

4. **Dashboard** (`/admin`) — total leads, count by pipeline stage, and leads
   per trip. The numbers a team lead glances at each morning.

5. **AI assist** (on each lead) — three tools, all server-side:
   - **Draft WhatsApp** — a warm first message in the Nomichi voice, built from
     the trip details and what the traveller told us.
   - **Read the vibe** — a fit suggestion for slow, small-group travel, with a
     one-line reason. A suggestion only, never an automatic reject.
   - **Summarise calls** — turns the call log into one line: where this stands
     and what to do next.

---

## Tech

| Area      | Choice                                                        |
| --------- | ------------------------------------------------------------- |
| Framework | Next.js 15 (App Router), TypeScript, React 19 Server Actions  |
| Database  | Supabase Postgres, with enums, foreign keys and RLS           |
| Auth      | Supabase Auth (email + password) via `@supabase/ssr` cookies  |
| Styling   | Tailwind CSS, the Nomichi palette, Poppins + Fraunces         |
| AI        | Anthropic Claude (Haiku), called only from the server         |
| Hosting   | Vercel                                                        |

---

## Data model

See [`supabase/schema.sql`](supabase/schema.sql). In one breath:

- **trips** — the journeys the team sells. `price_inr` is stored including GST,
  in whole rupees (integers, so no money rounding surprises). A check
  constraint keeps `end_date >= start_date`.
- **profiles** — one row per team member, created automatically on signup by a
  trigger. A lead's `owner_id` points here.
- **leads** — a traveller enquiry. `group_type` and `status` are Postgres enums,
  so a bad value cannot be stored. `trip_id` is `on delete set null`, so
  deleting a trip never deletes the human who enquired.
- **touchpoints** — the call log. Note plus next action, timestamped.
- **lead_activity** — an append-only timeline the app writes on create, status
  change, owner change and note.

---

## Run it locally

**Prerequisites:** Node 18+ and a free Supabase project.

1. **Install**

   ```bash
   npm install
   ```

2. **Set up the database.** In the Supabase dashboard, open the SQL Editor and
   run, in order:
   - [`supabase/schema.sql`](supabase/schema.sql) — tables, enums, triggers, RLS
   - [`supabase/seed.sql`](supabase/seed.sql) — 4 trips and 6 leads

3. **Environment variables.** Copy `.env.example` to `.env.local` and fill in:

   ```bash
   cp .env.example .env.local
   ```

   | Variable                        | Where it is used                          |
   | ------------------------------- | ----------------------------------------- |
   | `NEXT_PUBLIC_SUPABASE_URL`      | client + server, safe to expose           |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | client + server, protected by RLS         |
   | `SUPABASE_SERVICE_ROLE_KEY`     | **server only**, public enquiry insert    |
   | `ANTHROPIC_API_KEY`             | **server only**, AI features (optional)   |

4. **Run**

   ```bash
   npm run dev
   ```

   The public page is at `http://localhost:3000`, the admin at `/admin`.

### Create your admin account

The admin needs a real user. The quickest way:

- Supabase dashboard → **Authentication → Users → Add user** → enter an email
  and password and tick "Auto Confirm". A `profiles` row is created
  automatically by the signup trigger.

Then sign in at `/login`. To take ownership of the seeded leads, open any lead
and assign yourself as the owner.

---

## Deploy to Vercel

1. Push this repo to GitHub and import it in Vercel.
2. Add the four environment variables above in **Project Settings →
   Environment Variables**.
3. Deploy. The same Supabase project backs local and production.

---

## Security notes

- No secrets in the repo. Everything is in environment variables, and
  `.env.local` is gitignored. `.env.example` documents the shape.
- The Anthropic key and every AI call live on the server. The browser never
  sees the key or the prompt.
- Public enquiries are inserted server-side with the service-role key, so the
  `leads` table is never exposed to the anonymous key. The public can read open
  trips only, enforced by Row Level Security.

---

## Decisions I am most proud of

1. **The data model does the guarding.** Pipeline stages and group types are
   Postgres enums, money is an integer including GST, and `end_date >=
   start_date` is a check constraint. Bad data cannot be stored, so the app code
   stays simple and honest.

2. **Server-side by default.** Mutations are React Server Actions, reads are
   Server Components, and the AI and public insert paths run only on the server.
   The browser ships almost no data-access code, and there is one clear place
   per action to reason about.

3. **The AI is a colleague, not a gimmick.** It drafts in the Nomichi voice
   (no exclamation marks, no em-dashes, no "unlock" or "embark"), suggests a
   vibe fit without ever auto-rejecting, and summarises the call log into the
   one line an associate actually needs. It also degrades gracefully: with no
   API key, the product runs and the panel says so plainly.

---

## What I would do with another week

- **Owner-scoped RLS.** Today the whole team sees every lead, which is the right
  call for a small desk that reassigns and covers for each other. With more time
  I would add a role flag and an owner-scoped read policy (the policy is one line
  in `schema.sql`) so associates see their own board while leads see all.
- **Realtime.** Use Supabase realtime so a new enquiry appears on the admin
  board without a refresh.
- **Duplicate detection.** Flag when the same phone or email enquires twice.
- **Trip seat counts.** Show seats remaining as leads are confirmed against a
  trip, and warn before a trip oversells.
- **Tests.** A handful of tests around the validation schemas and the enquiry
  submit action, where the real-world mess lives.

---

## Project structure

```
src/
  app/
    page.tsx                 public enquiry page
    login/                   team login
    admin/                   authenticated CRM (layout guards it)
      page.tsx               dashboard
      leads/                 list + [id] detail
      trips/                 list + new + [id] edit
    api/leads/export/        CSV export (authenticated)
    actions/                 server actions: auth, leads, trips, ai
  components/                public + admin UI
  lib/
    supabase/                server, client, admin, middleware clients
    queries.ts               read helpers (server)
    validation.ts            shared Zod schemas
    ai.ts                    server-side Claude calls
    types.ts, constants.ts, format.ts
  middleware.ts              refreshes session, guards /admin
supabase/
  schema.sql                 tables, enums, triggers, RLS
  seed.sql                   3 to 4 trips and a handful of leads
```
