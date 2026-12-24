# Synapse - Sneha

**One Challenge. Every Day. A Sharper Mind.**

A daily brain-training platform. Every user gets exactly one carefully designed
challenge per day at the difficulty level they chose — a number sequence, a
logic deduction, a magic square, a memory drill — then a full explanation of how
to think about it. Streaks, points and achievements exist to make the habit
stick.

This is not exam preparation and not a quiz app. The product is the daily ritual.

---

## Status

| Phase | Scope | State |
|---|---|---|
| 1 | Design system, landing, auth, onboarding, dashboard | Built |
| 2 | Challenge engine, hints, explanations, streaks, points | Built |
| 3 | Interactive Sudoku, water sorting, matchstick, sliding puzzles | Built |
| 4 | Admin dashboard: authoring, scheduling, analytics | Not started |

Deployed and verified at **https://synapse.snehagupta.workers.dev**.

All twelve challenge formats have renderers: `mcq`, `numeric`, `text`,
`sequence`, `ordering`, `grid_fill`, `memory`, `visual_mcq`, `sudoku`,
`water_sort`, `matchstick` and `sliding_puzzle`. An unrecognised format
degrades to a clear notice rather than a blank screen, so the admin panel will
be able to schedule a format this build does not yet draw.

The four games each come with a short illustrated introduction, shown the first
time a user meets that game and reopenable from the challenge screen.

---

## Stack

- **React 19** + **TypeScript** + **Vite 8**
- **Tailwind CSS 4** — CSS-first theming, tokens in `src/index.css`
- **Framer Motion** for transitions, **lucide-react** for icons
- **Cloudflare Workers** + **Hono** for the API
- **Cloudflare D1** (SQLite) for storage
- Authentication is ours: peppered PBKDF2 and revocable server-side sessions

Game rules live in `shared/`, imported by both the browser and the Worker, so
the two sides cannot disagree about what a legal move is.

One Worker serves both the API (`/api/*`) and the built SPA, so there is a
single origin in production and the session cookie needs no CORS handling.

---

## Running it locally

Needs Docker only if you want remote-like D1; the default local D1 is a plain
SQLite file managed by Wrangler, so nothing else is required.

```bash
npm install
npm run db:migrate
```

Then, in two terminals:

```bash
npm run dev:worker
```

```bash
npm run dev
```

The Vite dev server on :5173 proxies `/api` to the Worker on :8787, which keeps
the two same-origin so the session cookie behaves exactly as it will in
production. If the API is not running, the app says so explicitly instead of
failing with an opaque network error.

To exercise the real production shape instead — one Worker serving the built
SPA and the API together — run `npm run build` and open http://localhost:8787.

`.dev.vars` holds `SESSION_SECRET` for local development. It is gitignored.

---

## Deployed

**https://synapse.snehagupta.workers.dev**

One Worker, `synapse`, serving the API and the SPA from a D1 database of the
same name in the APAC region. The production database carries the 55 seeded
challenges and no user accounts.

To ship a change, `npm run deploy` — it builds and uploads in one step.

### Setting this up again from nothing

```bash
npx wrangler login
```

```bash
npx wrangler d1 create synapse
```

Put the returned `database_id` into `wrangler.jsonc`, then:

```bash
npx wrangler d1 migrations apply synapse --remote
```

```bash
openssl rand -base64 48 | npx wrangler secret put SESSION_SECRET
```

The Worker refuses to serve auth routes without that secret rather than
silently weakening password hashing.

**Keep a copy of it somewhere safe.** It is the pepper mixed into every
password before PBKDF2, so it is not a rotatable credential: changing it
invalidates every existing password in the database. Cloudflare will not show
it to you again after upload. The local copy is in `.session-secret.prod.local`,
which `.gitignore` covers via `*.local`.

```bash
npm run deploy
```

---

## How the rules are enforced

Every product rule that matters is enforced in the Worker, which is the only
process holding a database binding. The browser cannot compute correctness,
points or streaks, and is never sent the information it would need to.

**Answers are withheld.** Correct answers live in their own table, and nothing
reads it except the submission and review paths — both of which run only after
an attempt exists. The challenge payload sent to the browser has no answer field
at all. `GET /api/challenges/:id/review` returns 404 for a challenge you have
not attempted, so the answer cannot be fetched by guessing URLs.

**Hints are metered.** The daily payload carries a hint *count*, not hint text.
Each hint is fetched individually, so a user cannot read ahead in the response.

**One credit per day, guaranteed.** Daily credit is held by
`user_challenge_attempts.counted_for_day` under a partial unique index on
`(user_id, counted_for_day)`. Double credit is impossible at the storage layer,
not merely unlikely in application logic — if two submissions race, the loser is
recorded as practice.

**Dates are the user's own.** `userToday()` resolves the caller's current date in
the IANA timezone stored on their profile, using `Intl` on the server. Every
streak decision and every "has this been released" check uses it. No client clock
is trusted, and an invalid zone falls back to UTC rather than throwing.

**Tomorrow stays hidden.** Every challenge query filters on
`status = 'published' AND scheduled_date <= userToday()`. Future challenges are
seeded and invisible — 35 exist, 25 are currently visible.

**Progress is server-written only.** There is no endpoint that writes an attempt,
a point total, a streak or an achievement directly. They move only as a
side-effect of `POST /api/challenges/:id/submit`.

**Games are judged, not taken on trust.** Each of the four games is checked in
the way that actually costs something to fake:

| Game | How a submission is judged |
|---|---|
| Sudoku | The grid is validated against the rules *and* the puzzle's given cells. Any genuinely valid completion is accepted; the solution is never sent to the browser. |
| Matchstick | The layout is decoded back to an equation, the stick count must be unchanged, the move count must match exactly, and the arithmetic must come out true. |
| Water sort | The *pours* are replayed from the starting tubes. Every move must be legal and the result must be sorted. |
| Sliding puzzle | The *slides* are replayed from the starting grid. |

The last two matter because their goal state is public — the sliding target is
drawn on screen and a sorted set of tubes is trivially derivable. Accepting a
finished board would accept a claim rather than a solution, so the server
replays what the player actually did instead. Submitting a finished board with
no moves is rejected, and there is a test for exactly that.

**Admin is a backend fact.** `PATCH /api/profile` ignores `is_admin` entirely, so
a user cannot promote themselves — the same guarantee the column-level grant
provided in the Postgres design this replaces.

**Credentials.** Passwords are HMAC'd with a server-side pepper that lives in
Worker secrets, then stretched with PBKDF2-HMAC-SHA256 (100k iterations), so a
leaked database cannot be attacked offline. Sessions are opaque 256-bit tokens
stored only as their SHA-256, in an httpOnly cookie, and signing out deletes the
row rather than just clearing the cookie. Failed sign-ins are throttled per email.

---

## Scoring

Speed is deliberately not scored. Consistency and unaided thinking are.

| | |
|---|---|
| Correct | challenge points + 10 per level above 1 |
| Correct, no hints | a further +30% of base |
| Each hint used | −15% of base, capped at −50% |
| Incorrect | 10 points — showing up still counts |
| Practice / repeat | 0 points, streak untouched |

Submitting an answer completes the day and maintains the streak whether or not
it was correct. That is a product decision in favour of the habit: accuracy is
tracked separately and shown on the progress page, so a wrong answer costs you
accuracy but not the chain.

### Streaks

- Finished yesterday → streak + 1
- Missed exactly one day, a freeze available → streak + 1, one freeze spent
- Missed one day, no freeze → reset to 1
- Missed two or more days → reset to 1, and no freeze is wasted
- Milestones at 3, 7, 14, 30, 60 and 100 days

### Achievements

Two families, deliberately scored differently. Milestones phrased as *completed*
(`challenges_completed`, `streak_days`, `points_total`) count only credited daily
attempts. Milestones phrased as *solved correctly* (`category_completed`,
`difficulty_completed`, `no_hint_solves`) count any correct attempt, practice
included — solving ten mathematics puzzles is an accomplishment whether or not
they were that day's challenge. Each unlocks once.

---

## Layout

```
src/
  components/
    ui/              Button, Card, Badge, Input, Progress, Modal, Toast, Skeleton
    layout/          AppShell (desktop nav + mobile tab bar), Logo
    StreakCalendar, StatTile, CategoryIcon, AchievementBadge
  features/
    auth/            AuthProvider, sign-in and sign-up
    onboarding/      Level selection
    dashboard/       The landing screen after sign-in
    challenge/       ChallengePage, ResultPanel, GameTutorial
      renderers/     One component per interaction format, behind a single contract
    progress/        Streaks, accuracy, breakdowns, achievements, StatsProvider
    history/         Past challenges, replayable as practice
    profile/         Details, level changes, timezone
    marketing/       Landing page
    setup/           Shown when the API is unreachable
  lib/               api client, theme, useAsync, utils
  types/domain.ts    Mirrors the D1 schema and the Worker payloads
shared/
  gameRules.ts       Pour, slide and replay rules used by BOTH sides
worker/
  index.ts           Hono routes and the auth middleware
  auth.ts            Password hashing, sessions, credential checks
  engine.ts          Daily challenge, submission, streaks, achievements, progress
  validators.ts      Answer validation and move replay
  matchstick.ts      Seven-segment decoding and equation checking
  dates.ts           Timezone-correct date handling
  migrations/        D1 schema and seeded content
  testing/           unit tests, end-to-end API tests, and the puzzle generator
```

### Adding a challenge format

1. Write a renderer implementing `RendererProps` from
   `src/features/challenge/renderers/types.ts`. It reports `null` while the
   answer is incomplete, which is what keeps the submit button disabled without
   the challenge screen knowing anything about the format.
2. Register it in `src/features/challenge/renderers/index.tsx`.
3. Add the type to the `challenge_type` CHECK constraint, and if it needs new
   comparison logic, a branch in `validateAnswer`.

The challenge screen itself never changes.

---

## Tests

```bash
npm test
```

76 vitest assertions over the pure logic: timezone-correct date handling,
streak transitions (including freezes and multi-day gaps), the points formula,
every answer validator, the matchstick decoder and equation parser, and the
pour/slide/replay rules.

```bash
npm run dev:worker
```

```bash
npm run test:api
```

91 assertions against a running Worker over real HTTP with real cookies: sign-up
and sign-in, session revocation, throttling, the daily challenge, hints, the
one-credit-per-day guarantee, cross-user isolation, and each way an answer could
leak early.

The same suite can be aimed at a deployed Worker by passing a base URL, which is
how the production deployment was verified:

```bash
python3 -I worker/testing/api_tests.py https://synapse.snehagupta.workers.dev
```

Every account it creates is `<name>+<unix timestamp>@example.com`, so a run
against a real deployment is identifiable afterwards and removable with
`DELETE FROM users WHERE email LIKE '%+%@example.com'` — the foreign keys
cascade, so that clears the attempts, points, streaks and sessions too. It also
sends a `synapse-api-tests/1.0` User-Agent, because Cloudflare's edge turns away
urllib's default one with a 1010 before the request reaches the Worker.

These also *play* each game rather than asserting on payloads — the suite solves
the served Sudoku, searches for a sequence of pours, breadth-first searches the
sliding puzzle and brute-forces the matchstick move, then submits the result. A
puzzle that could not be solved would fail the suite.

---

## Seeded content

55 challenges — one per level across eleven days, spanning six days of history,
today, and four days ahead. Every one has progressive hints and an explanation
covering the approach, the worked steps, the common mistake, a reusable tip and
a takeaway.

Scheduled dates are relative to the day the migration runs, so a fresh database
always has a challenge for "today" at all five levels plus history to revisit.

The twenty game boards are not hand-authored. `worker/testing/generate_games.py`
builds each one from a solved state by legal moves, or checks it with a solver
before emitting it: Sudoku grids are pared back only while the solution stays
unique, water sort boards are kept only if a search solves them, sliding puzzles
are scrambled from the goal and their optimum measured, and matchstick puzzles
are made by perturbing a *true* equation, so reversing the perturbation is a
guaranteed solution. Re-run it to regenerate `0006_seed_games.sql`.

---

## Not done yet

- Admin dashboard — challenges are seeded by migration for now, so adding
  content currently means writing SQL or re-running the generator
- Analytics for administrators
- Password reset, email verification
- PWA install, push reminders, leaderboards, friends (deliberately deferred)

### A note on `supabase/`

That directory is the earlier Postgres implementation, before the move to
Cloudflare. It is no longer wired to anything. It is kept only because the D1
seed in `worker/migrations/0003_seed_challenges.sql` was generated from it, so
it is the provenance of the challenge content. Safe to delete.
