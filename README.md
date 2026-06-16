# Nomichi Trip Desk

A small CRM for a travel team that lives on Google Sheets today. A traveller
sends an enquiry from a public page, and the team works it from the first hello
to a confirmed seat without leaving the app or copy-pasting into a spreadsheet.

Built for the Nomichi engineering intern assignment.

- **Live app:** https://nomichi-trip.vercel.app
- **Admin login:** sign-in details are in the submission email (kept out of this
  public repo on purpose). You can also make your own in seconds, see "Make an
  admin account" below.

## How I read the brief

The real problem in the brief is that nothing talks to anything. Leads sit in
one sheet, trips in another, and the status of a lead lives in someone's head.
So the thing I cared about most was the join: a trip the team creates in admin
is the same trip a traveller can enquire about, and that enquiry lands live on
the team's board a second later. Get that loop right and the rest is detail.

I also took the "build the Nomichi one, not a generic CRM" line seriously. The
pipeline stages, the vibe-check question, the call log, contacting people on
WhatsApp first: those are shaped around how this team actually works, not a
Salesforce clone with the labels changed.

And I tried to keep the must-haves solid before reaching for anything clever. A
lead can be created from the public form and walked all the way to Confirmed
without a single broken step. The stretch work sits on top of that, not in
place of it.

## What's in it

There are three connected parts, a small dashboard, and one AI feature.

**Public enquiry page** (`/`). A calm, mobile-first page that lists the open
trips and takes an enquiry. The trips are read straight from the database, so a
trip created in admin shows up here on its own. The form asks for name, phone,
email, the trip, who is travelling, a preferred month, and a free-text "what
are you hoping this trip feels like". Phone and email are validated, and the
empty, error, and success states are all handled. On a phone there is a sticky
"Send an enquiry" bar so the form is always one tap away.

**Team admin** (`/admin`), behind a real login. The lead list has search across
name, email and phone, plus filters by status, trip and owner. The filters live
in the URL, so a view like "Spiti, unassigned, new" is a link you can send to a
colleague. Open a lead and you see everything they sent, a one-click pipeline
(New, Contacted, Qualified, Vibe check sent, Confirmed, with Not a fit as the
way out), a timestamped call log with a "next action", an owner you can assign,
and an activity timeline that fills itself in. There are Call and WhatsApp
buttons that deep-link to the traveller's number.

**Trips CMS** (`/admin/trips`). The team creates and edits trips here without
touching code: name, destination, dates, price including GST, seats, a
description, and an open or closed status. Open trips appear on the public page,
closed ones do not. This is the piece that makes the whole thing real.

**Dashboard** (`/admin`). Total leads, a count by pipeline stage, and leads per
trip. The few numbers a team lead actually glances at over the first coffee.

**AI assist**, on each lead. Three tools, all server-side:

- **Draft WhatsApp** writes a warm first message in the Nomichi voice from the
  trip and what the traveller told us.
- **Read the vibe** suggests whether someone looks like a fit for slow,
  small-group travel, with a one-line reason. It is a suggestion, never an
  automatic reject. That felt important.
- **Summarise calls** turns the call log into one line: where this stands and
  what to do next.

The AI runs through a small pipeline. If `ANTHROPIC_API_KEY` is set it uses
Claude, otherwise Gemini if `GEMINI_API_KEY` is set, otherwise it falls back to
a built-in template written in the same voice so the panel always gives the
associate something usable. Template drafts are labelled as such in the UI. Drop
in a working key and live generation just starts.

## The stack

Next.js 15 on the App Router with TypeScript. Reads are Server Components and
writes are Server Actions, so there is very little data-access code in the
browser. Supabase for Postgres and auth. Tailwind for styling, using the
Nomichi palette with Poppins for body text and Fraunces for the headlines.
Deployed on Vercel.

## The data model (where I started)

I drew the tables before I wrote a screen. It is in
[`supabase/schema.sql`](supabase/schema.sql), and the short version is:

- **trips** are the journeys the team sells. The price is stored as a whole
  number of rupees including GST, so there are no floating-point money
  surprises, and a check constraint stops a trip ending before it starts.
- **profiles** is one row per team member, created automatically by a trigger
  when someone signs up. A lead's owner points here.
- **leads** is a traveller enquiry. The group type and the pipeline status are
  Postgres enums, so a wrong value simply cannot be saved. The trip link is "set
  null" on delete, so removing a trip never deletes the person who asked about
  it.
- **touchpoints** is the call log: a note and a next action, timestamped.
- **lead_activity** is an append-only timeline the app writes to whenever a lead
  is created, moved, reassigned, or noted.

## Running it locally

You need Node 18 or newer and a free Supabase project.

1. Install dependencies.

   ```bash
   npm install
   ```

2. Set up the database. In the Supabase dashboard, open the SQL Editor and run,
   in this order:
   - [`supabase/schema.sql`](supabase/schema.sql) for the tables, enums,
     triggers and row-level security
   - [`supabase/seed.sql`](supabase/seed.sql) for 4 trips and 6 leads spread
     across the pipeline

3. Add your environment variables. Copy the example file and fill it in.

   ```bash
   cp .env.example .env.local
   ```

   | Variable | Used for |
   | --- | --- |
   | `NEXT_PUBLIC_SUPABASE_URL` | client and server, safe to expose |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | client and server, protected by RLS |
   | `SUPABASE_SERVICE_ROLE_KEY` | server only, used for the public enquiry insert |
   | `ANTHROPIC_API_KEY` | server only, the AI features (optional) |
   | `GEMINI_API_KEY` | server only, AI fallback (optional) |

4. Start it.

   ```bash
   npm run dev
   ```

   The public page is at `http://localhost:3000` and the admin is at `/admin`.

> A small gotcha if you are on Windows: do not keep this project inside a
> OneDrive folder. OneDrive locks files while Next.js is writing into `.next`,
> which throws `EPERM` errors during dev and build. A normal folder like
> `C:\dev\tripDay` fixes it. Vercel is not affected.

### Make an admin account

The admin needs a real user. The fastest way is the Supabase dashboard:
Authentication, then Users, then Add user. Enter an email and password and tick
"Auto Confirm User". The signup trigger creates the matching profile row for
you. Sign in at `/login`. To take over the seeded leads, open any lead and
assign yourself as the owner.

## Deploying

Push the repo to GitHub, import it in Vercel, add the same five environment
variables under Project Settings, and deploy. Local and production point at the
same Supabase project, so the seed data is already there when it loads.

## On keys and safety

No secrets are in the repo. Everything is an environment variable, `.env.local`
is gitignored, and `.env.example` only shows the shape. Every AI call and the
API key stay on the server, so the browser never sees either. Public enquiries
are inserted server-side with the service-role key, which means the `leads`
table is never opened to the anonymous key at all. The public can read open
trips and nothing else, and that is enforced in the database with row-level
security, not just in the UI.

## Three calls I am happy with

**The database does the guarding.** Enums for stages and group types, integer
rupees including GST, a check on the dates. Because bad data cannot be stored,
the app code stays small and I am not writing defensive checks everywhere.

**Server-side by default.** Reads are Server Components, writes are Server
Actions, and both the AI and the public insert run only on the server. There is
one obvious place to reason about each action, and the client bundle stays light.

**The AI behaves like a colleague, not a gimmick.** It writes in the house voice
(no exclamation marks, no em-dashes, none of the "unlock" and "embark" words),
it suggests a fit instead of deciding one, and it never falls over: with no key
at all the panel still hands you a usable draft and tells you it is a template.

## With another week

- **Owner-scoped access.** Right now the whole team sees every lead, which is
  the right call for a small desk that covers for each other. With more time I
  would add a role and an owner-scoped read policy so associates default to
  their own board. The policy is nearly a one-liner in `schema.sql`.
- **Realtime.** A new enquiry should slide onto the board without a refresh.
  Supabase makes this straightforward and I ran out of time to wire it up.
- **Seats that count down.** Show seats remaining as leads are confirmed against
  a trip, and warn before it oversells.
- **Duplicate detection.** Flag it when the same phone or email enquires twice.
- **A few tests.** Around the validation schemas and the enquiry submit action,
  which is where the real-world mess (bad numbers, empty fields) actually lands.

## Where things live

```
src/
  app/
    page.tsx                 public enquiry page
    login/                   team login
    admin/                   the CRM, guarded by its layout
      page.tsx               dashboard
      leads/                 list and [id] detail
      trips/                 list, new, and [id] edit
    api/leads/export/        CSV export, authenticated
    actions/                 server actions: auth, leads, trips, ai
  components/                public and admin UI
  lib/
    supabase/                server, client, admin and middleware clients
    queries.ts               read helpers used by the server components
    validation.ts            the shared Zod schemas
    ai.ts                    the server-side AI pipeline (Claude, Gemini, template)
    types.ts, constants.ts, format.ts
  middleware.ts              refreshes the session and guards /admin
supabase/
  schema.sql                 tables, enums, triggers, RLS
  seed.sql                   4 trips and 6 leads to start with
```
