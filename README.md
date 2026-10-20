# Effective Log

**A private strength training log that counts effective reps.**

Effective Log records your workouts and tells you how many *effective reps* each muscle
got: the hard reps close to failure, which drive muscle growth. Rate every set by how many
reps you had left (RIR, reps in reserve), and the app turns that into per-set, per-workout,
per-muscle and per-week totals.

**Your data never leaves your phone.** There are no accounts, no sign-in and no server. A
full Postgres database ([PGlite](https://pglite.dev), compiled to WebAssembly) runs inside
the browser and saves to the device. Once installed, the app works with no signal at all,
basement gyms included.

By **Vladimir Brusov**, strength coach ·
[vladimirbrusov83@gmail.com](mailto:vladimirbrusov83@gmail.com) ·
[CC BY-NC 4.0](#license)

---

## Contents

- [Why effective reps](#why-effective-reps)
- [How a set is scored](#how-a-set-is-scored)
- [Reference bands](#reference-bands)
- [Features](#features)
- [Getting started on a phone](#getting-started-on-a-phone)
- [Your data: privacy, backup and restore](#your-data-privacy-backup-and-restore)
- [What it does not do](#what-it-does-not-do)
- [How it works](#how-it-works)
- [Development](#development)
- [Deploying](#deploying)
- [Project structure](#project-structure)
- [Contact](#contact)
- [License](#license)

---

## Why effective reps

Not every rep in a set builds muscle equally. The reps that drive growth are the last few
before failure, when the muscle is working near its limit. A set of 10 stopped with 6 reps
still in the tank has done very little. The same set taken to 1 rep from failure has done a
lot.

Counting sets or total volume treats those two sets as the same. Effective reps don't. Rate
each set with its RIR, and the app counts only the reps that were close enough to failure
to count.

## How a set is scored

```
effective reps = min(reps, 5 − RIR), never below 0
```

| Set | RIR | Effective reps |
|---|---|---|
| 10 reps | 0 (failure) | 5 |
| 10 reps | 1 | 4 |
| 10 reps | 2 | 3 |
| 10 reps | 4 | 1 |
| 10 reps | 5+ | **does not count** |
| 3 reps | 0 | 3 (capped at the reps done) |

The rules that matter:

- **RIR runs 0–5**, where 5 means "5 or more left".
- **A set rated above 4 RIR counts for nothing anywhere.** It is a warm-up: it scores
  nothing, isn't a working set, and adds no volume and no estimated 1RM. There is no
  separate warm-up checkbox; the rating says it.
- **An unrated set is unknown, not zero.** It is left out of every total, and every total
  shows how many sets it covers ("12 of 14 sets rated"), so a low number can't be misread.
- **Rest-pause sets** have an activation set plus mini-sets. The activation set scores as
  usual and *every* mini-set rep is added in full. It is still one working set, and rating
  the activation set 5+ voids the whole thing. Mini-set reps are kept out of e1RM, PRs and
  volume, so they can't create a fake record.

The rule is written twice, once in TypeScript for the screens and once in SQL for the stats.
`npm run check` proves the two agree.

## Reference bands

The bars are coloured against these bands:

| What | Band |
|---|---|
| Hard sets per muscle per week | 5 is the floor, **10–16** is the productive range |
| Effective reps per muscle per session | **20–40** |
| Sessions per muscle per week | 2 |
| A "hard set" | a working set at 3 RIR or less |

Green means in range, amber means under or over, and red means below the floor. The bands
only describe what you did. They never become a suggested load.

## Features

**Today**
- The program you're running as a swipeable card. Tap a day to start it, or tap **Start**
  to see the whole week.
- This week at a glance: effective reps, sessions and volume.
- Drawers for hard sets per muscle and recent workouts.
- A gentle reminder when it's been 7 days without a backup.

**In the gym**
- The workout is a list of lifts. Tap one to log it.
- On each lift, **last session sits beside today**. You can compare with any older workout
  that had the lift.
- Sets go in through a sheet that stays above the iPhone keyboard: weight × reps, then an
  RIR chip, logged in one tap.
- Rest-pause switch, per-lift notes (last time | today), and a running muscle tally for
  the workout.
- A rest timer that starts when a set is logged and survives a locked phone.
- ✓ Done marks a lift finished; Finish closes the workout and records personal records.

**Programs**
- Three presets (Full Body 3×/week, Upper/Lower 4×/week, Push/Pull/Legs 6×/week) plus your
  own.
- Edit one day at a time: pick lifts from the library, drag to reorder, swipe to delete.
- Copy days, duplicate programs, hide presets, and pin the one you're running.

**History and Stats**
- Every finished workout, with effective reps per muscle and per set. Swipe a workout left
  to delete it.
- Stats over 7 days, 30 days or 1 year: effective reps, working sets, days and time
  trained, a 12-week effective-reps chart, per-muscle and per-exercise totals.
- Personal records by estimated 1RM (Epley), and a bodyweight log.

**Library and settings**
- 45 exercises across 15 muscle groups: Chest, Back, Traps, Spinal erectors, Front, Side
  and Rear delts, Biceps, Triceps, Quads, Hamstrings, Glutes, Calves, Core, Other. Add your own; near-duplicate
  names are caught.
- **Also works ½.** A lift can list helper muscles (bench press: triceps, front delts).
  Each set counts as a full set for the main muscle and half a set, with half its
  effective reps, for each helper. The built-in compound lifts come with helpers filled
  in; edit them, or set your own lifts' helpers, in the exercise library. Totals across
  all muscles still count every set once.
- kg or lb, default rest time, dark or light theme.

**The app itself**
- Installable to the home screen; runs full screen.
- Works fully offline after the first visit.
- Shows "New version — Reload" when an update is ready, and never reloads by itself in
  the middle of a set.

## Getting started on a phone

**iPhone**
1. Open the app's address in **Safari**.
2. Tap **Share** → **Add to Home Screen**.
3. Open **Effective Log** from the home screen and choose kg or lb.

Use the home-screen app, not the Safari tab. On iPhone the two keep **separate storage**, so
a week logged in a tab won't appear in the installed app. Safari shows an "Add to Home Screen
first" screen for this reason. If you've already logged in a tab, export a backup there and
restore it in the app.

**Android / desktop**
Open the address and use **Install app** from the browser menu, or just use it in the
browser. There, the tab and the installed app share the same log.

## Your data: privacy, backup and restore

Everything you log is stored in your browser's storage on that one device. Nothing is
uploaded, and the author can't see it. The one thing sent anywhere is an anonymous count of
which screens get opened (Vercel Web Analytics: no cookies, page address only with the
query string removed, nothing from the log).

The trade-off: **if the phone is lost, or its website data is cleared, the log goes with
it.** There is no copy on a server to fall back on. So:

- **Export a backup** under **More → Backup & restore**. You get one `.json` file with every
  workout, set, program, exercise and bodyweight entry. On iPhone, choose **Save to Files**
  and put it in iCloud Drive. Today reminds you after 7 days without one.
- **Restore** shows what the file holds (workouts, sets, date range) before anything changes.
  It then **replaces everything** on the device with the file's contents. It doesn't merge.
- The same file moves your log to a new phone, or from a browser tab into the installed app.

The app also asks the browser to keep its storage permanently, which installed apps get
automatically. Only one tab can have the app open at a time, so two tabs can't overwrite
each other.

## What it does not do

On purpose:

- **No coaching engine.** It never suggests a weight, a warm-up ladder, a deload or a next
  step. It records what happened and counts it.
- **No sync** between devices, and no accounts. Backup files are how data moves.
- **No tracking of your training data.** There's nothing to track it with.

## How it works

```
 Browser (your phone)
 ┌──────────────────────────────────────────────────────┐
 │  Next.js static pages (React 19, Tailwind 4)         │
 │        │  useLive(loader) / actions + refresh()      │
 │        ▼                                             │
 │  lib/db.ts  — the app's queries (plain SQL)          │
 │        │                                             │
 │        ▼                                             │
 │  lib/pg.ts  — PGlite: Postgres in WebAssembly        │
 │        │                                             │
 │        ▼                                             │
 │  IndexedDB "effective-log"  — the log, on the device │
 └──────────────────────────────────────────────────────┘
   Service worker: the whole app cached → works offline
```

- **Static site.** `next build` produces plain files in `out/`, and any static host can
  serve them. There are no API routes and no server code.
- **Real Postgres on the phone.** It has the same schema and the same SQL as the server
  version of the app ([IronLog](https://ironlog.brusovcoach.org)), so the stats and the
  effective-reps sums run as SQL aggregates on the device.
- **Schema on open.** `lib/schema.ts` runs every time the app opens and builds or upgrades
  the tables itself. There is no migration step on someone else's phone, so changes are
  **add-only**: new tables, new columns with defaults.
- **First open** downloads about 3 MB compressed: the app plus the database engine. After
  that the phone keeps it.
- **Time zones.** "Days trained" and week starts follow the phone's own time zone.

## Development

Requirements: Node 22+.

```bash
npm install
npm run dev      # http://localhost:3412
```

| Command | What it does |
|---|---|
| `npm run dev` | Dev server on port 3412 (webpack) |
| `npm run build` | Static site in `out/`, then writes the offline service worker (`out/sw.js`) |
| `npm start` | Serves `out/` on port 3412, the production build with offline support |
| `npm run check` | Effective-reps rule: TypeScript vs SQL, on an in-memory PGlite |
| `npm run smoke` | Runs every database function once on an in-memory PGlite |

Notes:

- **Webpack, not Turbopack.** Turbopack's bundle of PGlite fails at startup
  ("instantiateWasm is not a function"), so both `dev` and `build` use webpack.
- The service worker registers only in production builds (`npm run build && npm start`).
- It needs a secure context: `localhost` or `https`. A plain `http://` address on your
  local network won't work on a phone (no `crypto.randomUUID`, service worker or storage
  locks there).
- Each fresh browser profile is a brand-new phone with an empty log. That's handy for
  testing.

## Deploying

Any static host works. On Vercel:

- **Build command:** `npm run build`. This must be the npm script, not plain `next build`,
  or `sw.js` ships without its file list and the app won't work offline. Nothing errors,
  so check that the deployed `/sw.js` lists files.
- **Output directory:** `out`
- No environment variables.

## Project structure

```
app/                    pages (all client-rendered)
  page.tsx              Today
  start/                pick a day to start
  log/                  the workout in progress (?s=session)
  log/lift/             one lift: sets, set sheet, notes (?s=&l=)
  history/  history/view/
  programs/  programs/edit/  programs/day/  programs/new/
  stats/                stats, weekly chart, bodyweight
  exercises/            exercise library
  settings/             More menu; settings/preferences
  backup/  about/  contact/
  actions.ts            every write, then refresh() / go()
components/
  db-gate.tsx           opens the database, one tab at a time
  install-gate.tsx      iPhone "Add to Home Screen first"
  first-run.tsx         welcome: kg/lb and what effective reps are
  sw-register.tsx       service worker + "New version" banner
  …                     set sheet pieces, timer, pickers, UI kit
lib/
  pg.ts                 PGlite, Neon-compatible sql helper
  schema.ts  seed.ts    tables, 45 exercises, 3 preset programs
  db.ts                 all queries
  effective-reps.ts     the rule (TS + SQL)
  targets.ts            reference bands
  backup.ts             export / restore
  live.ts               useLive, refresh, go
  routes.ts             addresses that carry ids
public/sw.js            service worker template
scripts/                build-sw, check, smoke, make-icons
```

`CLAUDE.md` holds the detailed working notes: design decisions, the traps, and why things
are the way they are.

## Contact

Questions, bugs, or a lift you want in the library:
**Vladimir Brusov**, [vladimirbrusov83@gmail.com](mailto:vladimirbrusov83@gmail.com).

The author can't see your log. If a bug needs your data, export a backup and attach the
file yourself.

## License

© 2026 Vladimir Brusov.

Licensed under the [Creative Commons Attribution-NonCommercial 4.0 International License
(CC BY-NC 4.0)](https://creativecommons.org/licenses/by-nc/4.0/). You may share and adapt it
for **non-commercial** purposes, as long as you credit Vladimir Brusov, link to the license,
and say if you made changes. See [`LICENSE`](LICENSE).

PGlite is by ElectricSQL under the Apache 2.0 license; PostgreSQL under the PostgreSQL License. Next.js, React and
Tailwind CSS are under the MIT license.
