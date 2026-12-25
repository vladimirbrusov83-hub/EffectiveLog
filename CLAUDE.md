# Effective Log — working notes

The public copy of IronLogWeb (`~/Documents/IronLogWeb`, ironlog.brusovcoach.org), built
October 2026. Same screens, same effective-reps rules — **but no server and no accounts**.
Postgres itself (PGlite, WebAssembly) runs in the browser and stores the log in IndexedDB,
so each person's data stays on their own phone. Next.js 15 static export (`out/`),
TypeScript, Tailwind 4. By Vladimir Brusov, CC BY-NC 4.0 (`LICENSE`).

IronLogWeb is untouched and stays on Neon. Fixes to shared logic (effective reps, bands,
screens) may need making in both repos.

## How it differs from IronLogWeb — read first

| IronLogWeb | Effective Log |
|---|---|
| Neon via `@neondatabase/serverless` | `lib/pg.ts`: PGlite with the same `sql` shape (tagged template, `sql.query`, `sql.transaction`), so every query in `lib/db.ts` ran unchanged |
| `db/schema.sql` + `npm run db:push` | `lib/schema.ts`, applied on **every open**; seed (`lib/seed.ts`) once, recorded in `meta` |
| Server components + server actions | Client pages: `useLive(loader, deps)` loads on the phone; actions (`app/actions.ts`) end with `refresh()` instead of `revalidatePath` and `go()` instead of `redirect` (`lib/live.ts`) |
| `/log/<id>`, `/log/<id>/<logId>`, `/history/<id>`, `/programs/<id>`, `/programs/<id>/days/<dayId>` | `/log?s=`, `/log/lift?s=&l=&from=`, `/history/view?s=`, `/programs/edit?p=`, `/programs/day?p=&d=` — build them with `lib/routes.ts`. Pages reading the query wrap in `<WithQuery>` (Suspense, required by static export) |
| Passcode, middleware, login | Gone |
| Theme cookie | `localStorage` `effectivelog.theme` + inline script in `<head>` |
| SW caches assets only | SW precaches **the whole build** — fully offline (see below) |
| "Days trained" in America/Chicago | Session `TimeZone` = the phone's zone (`lib/pg.ts`) |

Layout wraps everything in `InstallGate` → `DbGate` → `FirstRun`:
- **InstallGate**: iOS Safari tab (not installed) gets "Add to Home Screen first" — tab and
  home-screen app have separate storage on iPhone. "Just looking" skips it
  (`effectivelog.useInSafari`) and Today then shows `SafariTabWarning`.
- **DbGate**: holds a Web Lock (`effective-log-tab`) so only one tab runs the database — two
  PGlite instances over the same IndexedDB would overwrite each other. Asks for persistent
  storage. Nothing renders until the DB is open (~1–3 s cold, wasm compile).
- **FirstRun**: welcome (kg/lb, what effective reps are) once; `meta.welcomed`.

### Landing page (`public/welcome/index.html`, served at `/welcome/`)
A plain static page (no React, no database): landing + an "Effective reps" explainer tab
(`#learn`, `#learn-*`) in one file, screenshots beside it. `WELCOME_SCRIPT`
(`lib/welcome.ts`, inline in `<head>`) sends a first visit to `/` there **only** when the
app isn't installed (standalone), there's no `effectivelog.*` localStorage key and no
`/pglite/effective-log` IndexedDB — so existing tab users never get bounced. Its app
links go to `/?app`, which sets `effectivelog.entered`. Only `/` redirects; deep links
don't. The page itself sends a standalone visit back to `/`.

### Rules for the schema — there is no migration step on other people's phones
`lib/schema.ts` runs every open and must stay idempotent. **Only add**: new table, new
column with a default (`ADD COLUMN IF NOT EXISTS`). Never rename, drop or reshape. Bump
`SCHEMA_VERSION` when it grows (stored in backups; a newer backup is refused by an older app).

### Timestamps
PGlite parsers turn `timestamptz` into ISO strings with a colon offset
(`2026-10-08T17:38:19.395-05:00`), because Safari's `Date` cannot parse Postgres's
`2026-10-08 17:38:19-05`. So **never cast a timestamp to `::text` in a query** — that skips
the parser. Dates stay `YYYY-MM-DD`.

### Backup (`lib/backup.ts`, `/backup`)
One JSON file, every row of every table (`app: "effective-log"`). Export uses the share
sheet (`navigator.share` with a File, **prepared before the tap** — iOS drops the gesture
across an await and throws NotAllowedError) where available, download otherwise; stores
`meta.last_backup`. Restore **replaces everything** in one transaction, after a summary
dialog; columns matched by name via `json_populate_recordset`, so older files restore
into newer schemas. Today nudges after 7 days without a backup once a workout exists.

### Offline service worker
`public/sw.js` is a template. `npm run build` = `next build && node scripts/build-sw.mjs`,
which writes `out/sw.js` with every file in `out/` precached (~19 MB incl. the 10 MB
wasm) and a content-hash VERSION. Pages are matched ignoring the query string. A new
version installs in the background and waits; `components/sw-register.tsx` shows "New
version — Reload" and only reloads on that tap (never mid-set).

### Build traps
- **Webpack, not Turbopack.** Turbopack's bundle of PGlite dies with
  "instantiateWasm is not a function" (PGlite 0.5.8, Next 15.5.23). `dev` and `build`
  both run webpack.
- Static export: no `cookies()`, no server actions, no dynamic `[id]` folders.
- **Offline needs `npm run build`** (it runs build-sw.mjs). A host running plain `next build`
  ships sw.js with an empty PRECACHE: no error, just not offline. After deploying, check
  the served `/sw.js` lists files. Also https only: `crypto.randomUUID`, the service
  worker, Web Locks and persistent storage all need a secure context (localhost counts).
- Dev server is port **3412** so it never shares localhost storage with IronLogWeb.

### Commands
```
npm run dev      # localhost:3412
npm run build    # out/ + out/sw.js
npm start        # serve out/ on :3412 (the SW only registers in production builds)
npm run check    # effective-reps TS vs SQL, on in-memory PGlite
npm run smoke    # every lib/db.ts function once, in-memory PGlite
```
Browser tests: Playwright from `~/Documents/threshold-agents/node_modules`, at 375px,
fresh context each run (that is a brand-new phone). Kill servers by port.

Live: https://effective-log.vercel.app (Vercel, auto-deploys from GitHub vladimirbrusov83-hub/EffectiveLog, private). Deploy = commit + push.

---

Everything below is carried over from IronLogWeb and still describes the screens and
rules. Where it mentions Neon, server components or `revalidatePath`, read the table above.

## Scope — read before adding anything

**No coaching engine.** CoachBrain, CoachBrainGate, CoachBrainMapper, CoachView and
ProgressionEngine were all dropped on purpose — that includes warmup ladders, suggested
next weights, plateau detection and deload warnings. This app records what happened and
counts it. Nothing suggests a load. Same line as
[[clientprogram_project]], and it is the one to defend.

Effective reps are the exception that proves it: they describe a set that is already
logged. They never point forward.

## Effective reps

`lib/effective-reps.ts` is the only definition, in two forms — a TS function and
`effectiveRepsSQL`. Change one, change the other.

```
min(reps, 5 − rir), floored at 0 — and nothing at all above 4 RIR
```

The four null cases are load-bearing: no RIR, warmup, not-ticked, and **anything above
`MAX_COUNTED_RIR` (4)**. All return null and stay out of every sum. **Do not "fix" this to
zero.**

A set over 4 RIR counts for nothing anywhere — no score, not a working set, no volume, no
e1RM. That rule replaced the warm-up checkbox in September 2026 at Vladimir's request: an
easy set says so through its rating instead of through a tick box. The `is_warmup` column
stays and is still honoured for rows that have it, but nothing writes it any more.

There are therefore **two** rules kept in two languages, and `npm run check` asserts both:

| TypeScript | SQL | Decides |
|---|---|---|
| `effectiveReps()` | `effectiveRepsSQL` | what one set scores |
| `isCountedSet()` | `countedSetSQL` | whether it counts at all |

An unrated set is unknown, not easy, and every screen showing a total also shows the
scored/working count so a low number cannot be misread. RIR runs 0–5 where 5 means "5 or
more", which is the value that drops a set out entirely.

Never store it in a column. It is derived on read.

### Rest-pause

Ported from the EffectiveReps page in September 2026 at Vladimir's request. The set
sheet has a **Rest-pause set** switch; on, the Reps box becomes **Activation** and a
third box, **Mini-sets**, takes the total of all the mini-set reps. Stored in
`set_logs.rest_pause_reps` (NOT NULL DEFAULT 0 — `effectiveRepsSQL` adds it straight
on). `reps`/`rir` stay the activation set and score as usual; every mini-set rep is
added in full. Still **one** working set, and RIR over 4 voids the whole thing.

- Mini-set reps are **not** folded into `reps`: e1RM, PRs and volume read the
  activation set only, so mini-sets cannot mint a fake PR.
- The switch is **off** on every new set — never carried from the previous one.
- Rows show `60 × 10 + 6 @1`.

## Muscle groups

`MUSCLE_GROUPS` in `lib/types.ts`. Legs and Shoulders were split in September 2026 at
Vladimir's request: Quads / Hamstrings / Glutes / Calves and Front / Side / Rear delts.
Traps and Spinal erectors added October 2026 (list only — no preset lift uses them yet).
One **main** muscle per lift, plus optional **"Also works ½"** helpers (see below). The
group is a text snapshot in three tables (`exercises`, `planned_exercises`,
`exercise_logs`), so renaming a group means updating all three, not just the list and the
seed: `db-push` inserts with ON CONFLICT DO NOTHING and never rewrites a stored group.
A value missing from the list shows as the first option in the edit selects.

### Also works ½ (secondary muscles)

Ported from the EffectiveReps page in October 2026 at Vladimir's request (option A of
three: helpers live on the library row; clients set them on their own lifts).
`secondary_muscles text[]` on `exercises`, snapshotted like `muscle_group` into
`planned_exercises` and `exercise_logs` — every insert that copies `muscle_group` copies
it too (`saveProgram`, `saveProgramDay`, `copyProgramDay`, `startSession`;
`addExerciseToSession` reads it from the library row). `updateExercise` carries a change
to program rows and history, so editing helpers re-counts the past.

- Each set credits the main muscle 1 and every helper `SECONDARY_CREDIT` (0.5): half a
  working set, half a hard set, half its effective reps and volume. A helper equal to the
  main muscle, or listed twice, counts once.
- Two languages again: `muscleCredits()` (TS, `effectiveRepsByMuscle`) and
  `muscleCreditSQL` (LATERAL, `getMuscleTotals`, `getWeeklyMuscleTotals`). `npm run check`
  asserts they agree.
- **Per-muscle numbers can be fractional and their sum is more than the real total.**
  Never add `MuscleSlice`s up into a session or headline number. The weekly chart's "All"
  sums `isPrimary` rows only.
- `sessions` per muscle counts a session where the muscle got any credit, helper included.
- Presets get helpers from `SECONDARY_MUSCLES` (`lib/seed.ts`) via `fillSecondaries` in
  `lib/schema.ts`, once per phone (`meta.secondaries_v1`), on empty rows only, history
  included — so existing phones got bench → triceps credit back-dated. A helper someone
  clears stays cleared. Changing that map later reaches new installs only, unless it
  ships with a new flag.
- UI: `components/secondary-muscles.tsx` chips in library New + Edit and the picker's New
  exercise dialog. The main muscle is never offered and is dropped from helpers when
  picked. The day editor does not edit helpers; it carries them through.
- **Changeable mid-workout** (Dec 2026, his ask, ported from IronLogWeb cc7dc44): the
  `+ ½ muscle` pill under the lift name on the gym screen opens a sheet with the same chips;
  each tap saves via `setLiftSecondary` → `db.setSecondaryForLog`, which writes the library
  row and every program row and logged lift of that lift (by library id or name), so history
  re-counts. Unlike IronLogWeb it stays **multi-select** here (several helpers allowed).

Changing a lift's group in the exercise library (`updateExercise`) carries it to
`planned_exercises` and `exercise_logs` as well, matched by `exercise_id` or the old name,
so history re-counts under the new muscle. A group changed on one row in the day editor
stays on that row. Lists sort by `MUSCLE_GROUPS` order (`byMuscleThenName`), not
alphabetically, so the three delts and the four leg muscles sit together.

## Reference bands (lib/targets.ts)

The only "targets" in the app, taken from Vladimir's own paper *Hypertrophy Training —
Principles That Work* (2026, rev3, `~/Documents/Hyper_gulde/`): 5 hard sets a week per
muscle is the floor, 10–16 the productive range; 20–40 effective reps per muscle per
session; 2 sessions a week. A "hard set" is a working set at RIR ≤ 3. They colour bars on
Today, Stats, History and the program editor. They never turn into a suggested load —
that stays the line. `getMuscleTotals` returns `hardSets` and `sessions` for them.

## Stats layout

Order (Vladimir, Oct 2026): window tabs, headline, **Days & time trained**, **Effective reps
by week**, then By muscle group, By exercise, Personal records, Bodyweight, How this
is counted (last). By muscle group, By exercise and Personal records are native `<details>`
(`Fold` in `page.tsx`), closed by default, count on the summary row. Days & time is
`app/stats/training-time.tsx`: a 5-across picker (7d/30d/90d/1y/All) showing one window's
days + sessions + time; all windows come from the server, the pick is `localStorage`
(`effectivelog.stats.timeWindow`).

## Stats: effective reps by week

One chart, not one per muscle (Vladimir, Oct 2026, to save screen space). `app/stats/weekly-chart.tsx` takes `getWeeklyMuscleTotals(12)` — every week start in the window (drawn as connected dots; a week with nothing for the picked muscle breaks the line and shows a grey dot on the baseline) plus per-muscle-per-week rows — and a chip row picks All muscles or one group. "All" is the sum of the rows. The pick is remembered in `localStorage` (`effectivelog.stats.muscle`). The line under it carries the `rated of sets` count. It ignores the 7d/30d/1y tabs; it is always the last 12 weeks. **Intensity** (Oct 2026, ported from IronLogWeb) is sets ÷ minutes trained per week. It is the one number that counts **every ticked set**, warm-ups and 5 RIR included (`allSets`), because their time is in the minutes; everything else stays on `countedSetSQL`. Time belongs to a whole workout, so it covers all lifts and hides the chips.

## Design

Barlow Condensed (display, all big numbers) + Barlow (body) via `next/font`. Tokens in
`app/globals.css`; `.display`, `.eyebrow`, `.tnum`, `.rise` are the utility classes.
Band colours: green in range, amber under/over, red below floor. The gym screen hides
the bottom nav and floats the rest timer instead; it auto-starts when a set is logged.

## The gym is two screens

Vladimir asked for the split in September 2026: "when I start a day it should be a list of
exercises, and to track sets and see previous workouts you click on the exercise — so
tracking sets is a new screen." Five lifts of two-column cards down one page left too
little of either side readable.

**`/log/[id]` — the session.** The sticky scoreboard (effective reps, the
`scored/working` rated line, per-muscle chips) over **one row per lift**: position, name,
muscle, `done/planned` sets, the last set done, its effective reps, a chevron. The whole
row is the link — nothing on it is separately tappable. Then Add exercise, session notes,
Finish and Discard. It no longer loads `getLastSessionSets`; that belongs to one lift.

**`/log/[id]/[logId]` — one lift.** The notes card (last note | today's note), then last session's complete set
list beside today's, the `+ Add set` button, and the ⋯ drawer: effective reps per muscle
for the whole workout so far (bars against the 20–40 band, this lift's muscle in bold),
with a **Last** tab showing the same for the previous workout (`getPreviousSession`: last
finished run of the same program day, else the most recent finished workout), and nothing else — Remove exercise was taken out of it at his request, so a lift cannot
currently be removed from a running workout (`dropExercise` is still in actions). The drawer used to hold the per-session note; it moved to the right half of the notes card. It is a real page and can be landed on directly, so it repeats the
`finishedAt → /history/[id]` guard and `notFound()`s on a `logId` that is not in the
session.

### Notes on a lift: last | today

Vladimir first asked (September 2026) for a note he would see next time he did the lift,
and got the library's standing note. On 2026-09-28 he asked for it split like the sets:
last workout's note on the left, today's on the right, each tap-to-open for the full text.

| Where | Column | Notes |
|---|---|---|
| Right half, "Note · Today" | `exercise_logs.notes` | this session's; saved via `noteExercise` when the window closes |
| Left half, "Note · <date>" | last finished session's `exercise_logs.notes` | from `getLastSessionSets` (`LastSession.notes`, first non-empty by position) |

- **Setup note** (Oct 2026, his ask: a "permanent" note — seat, pins, grip): a strip above
  the split, `SetupNote`. It is `exercises.notes` (the library field, one copy), shown every
  time the lift comes round, edited and deleted right there via `noteLibraryExercise`, and
  still editable under More → Exercises. Empty, it is one dashed "+ Setup note" line. No
  library row (`getExerciseNote` null) → no strip. It is no longer the left half's fallback.
- The card is its own `<section>` above the sets, **not** inside the Today column, whose
  tap opens the set sheet.
- It shows for one-off lifts with no library row too — per-session notes need none.
- Today's note is saved explicitly in the window's close handler, not on blur: iOS often
  skips the blur when a fixed overlay unmounts. The window is anchored to the top so the
  keyboard comes up below it.
- `getExerciseNote(name)` still resolves the library row **by name**, not by
  `exercise_id` (`ON DELETE SET NULL`, and a one-off never had one).
- `noteLibraryExercise` writes the setup note from the gym (notes only, so it never pushes
  stale name/group over a library edit); the exercise base edits it through `editExercise`.

- `getLastSessionSets` supplies the left column: the most recent *finished* session per
  lift, every completed set of it. It merges duplicate logs of the same name in that
  session rather than dropping one, which `DISTINCT ON` alone would do. The exercise
  screen passes it one name.
- Sets are still entered through a **sheet**, never inline. A full screen invites putting
  weight/reps boxes back into the card; that was decided against and the reasons below
  (keyboard, focus, one-write saves) have not changed.
- `logSet` is the only way a set is written. It sends weight, reps, RIR and `isCompleted`
  in **one** call, so nothing lands half-saved. `saveSet`/`appendSet`/`db.addSet` were
  deleted when the inline grid went; do not bring back a two-write path.
- A program day still lays its planned sets out as empty rows. A new set **fills the next
  empty row** before appending, so the plan is consumed instead of sitting blank beside
  what happened. `finishSession` still sweeps any left over. **The row is picked in the
  database at save time (`db.logNewSet`), never from the screen's `fillId`**: the screen
  reloads a moment after a save, and two quick sets sent the same stale row id, so the
  second overwrote the first (found in the 4-week test, Oct 2026).
- Calendar dates (bodyweight) use `localDate()` from `lib/types.ts`, never
  `toISOString().slice(0, 10)` — that is UTC and already tomorrow on a US evening.
- Every action calls `refresh()`, which reloads every mounted `useLive` — both gym screens
  included.
- Logging a set leaves you on the lift. There is no jump to the next exercise, by choice.
- **✓ Done** at the bottom of the lift sets `exercise_logs.is_done` and `router.replace`s
  back to the list, where that row turns green with a ✓ in place of its number. The
  write lands before the navigation. A done lift shows "Marked done ·
  undo" under the button. It is only a marker: it changes no counting and nothing else
  reads it.
- The sheet prefills from **this session's previous set**, never from last week. Last
  week's numbers are on the left to be read. That distinction is the no-suggestions line.
- Saving a new working set starts the rest timer; editing an old one does not.
- The rating chips call `preventDefault` on mousedown so focus stays in the number field.
  Without it, every tap on a rating closed the keyboard and the sheet dropped back down.
- The sheet sits above the on-screen keyboard. `useVisibleArea` reads
  `window.visualViewport` — iOS Safari does **not** shrink the layout viewport for the
  keyboard, so a `fixed` sheet pinned to the bottom lands underneath it. The overlay is
  pinned to the visual viewport's `offsetTop` + `height`, re-read for ~20 frames after
  each event: subtracting the keyboard from `bottom` left it a little under the keyboard
  (Oct 2026), because iOS pans the page after the resize event fires. The sheet body
  scrolls and the Log/Save buttons are pinned outside it, so they stay reachable with
  only a few hundred pixels of screen left.

### Compare with an older workout

The left column's "Last · date" label is a button. It opens **Compare with**, every finished
workout that logged this lift (`getLiftSessions`, newest first, heaviest set shown), and a
pick reloads the screen with `?from=<session id>` (`getLiftSetsInSession`). The label turns
orange and drops "Last ·" while a picked one shows; picking the newest clears `?from`. It
feeds `last` everywhere — the set sheet's "Last time:" and the notes split follow it. Not
saved anywhere: leaving the screen goes back to the most recent.

## Deleting from History

A row on `/history` slides left to uncover **Delete**, which opens an inline confirm —
the same two-step shape as the exercise library, not `window.confirm`. Tapping the card
still opens the session. `app/history/swipe-row.tsx` holds the gesture; the cards
themselves are still built on the server in `page.tsx` and passed in as `card`.

Three things it will not survive losing:

- **`onDragStart` is prevented.** The card is a `<Link>`, and an `<a href>` is natively
  draggable: the browser started a link drag two pixels in, fired `pointercancel`, and
  the swipe died on the spot. This was the whole bug, and it looks like the gesture is
  simply not wired up.
- **move/up listen on `window`**, attached for the length of one gesture. Element
  handlers stop arriving once the card has translated out from under the finger, and
  `setPointerCapture` did not make up for it.
- **`touch-action: pan-y`, never `none`.** The list still has to scroll under a finger
  that starts on a card. The axis is decided in the first 8px and a vertical gesture is
  handed straight back to the browser.

The click that ends a swipe is eaten in `onClickCapture`; a tap on an already-open row
closes it. Deleting calls `removeSessionFromList`, which is `removeSession` without the
redirect — the row just goes. Both revalidate **`/`** as well, because the home card
orders programs by their last session and would otherwise point at a deleted one.

## The program editor is per-day

`/programs/[id]` is the program: name, the days in order, and what the week adds up to.
`/programs/[id]/days/[dayId]` is one day, and it is the only place lifts are added, ordered
or removed. **Save day** is explicit and the button doubles as the dirty flag — `No
changes`, `Save day`, `Saved`.

- `saveProgramDay` replaces one day's name and planned rows and leaves the rest of the
  program alone. This is better than the old whole-program `saveProgram`, which deleted and
  reinserted **every** day and so detached every past session from its `day_id`.
  `saveProgram` survives only because `duplicateProgram` uses it.
- A row is name + muscle-group chip; sets × reps live behind the `3 × 10` summary line.
  Vladimir asked for that specifically — the day list is scanned for which lifts and in
  what order, not for rep schemes.

### The Programs list

`app/programs/list.tsx`. Cards drag by a handle (`programs.position`, NULL until first
dragged, NULLs last by `created_at` so new programs land at the bottom — pinned no longer
sorts first) and carry Edit · Duplicate · Delete. The three presets are never deleted:
they get **Hide** (`programs.is_hidden`), which folds the card to one line with Show, they
do not swipe, and the program editor has no Delete button for them. `deleteOwnProgram`
refuses presets in SQL too. Own programs also swipe left to Delete; both deletes confirm.
The ★ pinned program cannot be deleted anywhere (no swipe, Delete says unpin first, the
editor button is disabled, and both delete queries carry `AND NOT is_pinned`).

### Swipe to copy or delete

`components/swipe-delete.tsx`. In the day editor a lift swipes left to **Delete** with
no confirm (it is only the draft until Save day), and **Save day** returns to the program.
On the program page a day swipes left to **Copy** or **Delete** (delete asks first).
A copy lands right after its source with the same name and lifts;
`program_days.copied_from` points at the original (a copy of a copy points at the
original too), and `MAX_DAY_COPIES` (3) caps copies per original in `copyProgramDay` and in the UI.
The drag handle and fields carry `data-no-swipe` so a press there never swipes.

### Adding lifts

`+ Add lifts` opens `components/exercise-picker.tsx`: muscle-group chips, name search, a
tick per row and an `Add N lifts` footer, so a day is filled in one visit. `+ New exercise`
is always in that list and opens a **dialog with its own name field** (seeded from the
search box and the active group chip when there is one). `createExercise` writes it, and it
comes back **already selected** and in the list, so it is never searched for twice. The
editor holds `library` in state for exactly that reason; the server prop only seeds it.

Near-duplicates are refused before saving: names are compared with all non-alphanumerics
stripped, so `bench-press` finds `Bench Press` and offers to use it instead. The unique
index only catches the case difference.

### Dragging

`useDragReorder` in `components/drag-list.tsx`, on pointer events because HTML5
drag-and-drop does not exist on touch. The handle captures the pointer and sets
`touch-action: none`; the list reorders live and `onSettle` fires once at the end, which is
where the save goes. The handle is a **44px column of its own**, ruled off from the text,
and the drag turns selection off on `document.body` for its duration — otherwise a drag
starting near the lift name selected it, magnifier and copy bubble included. `select-none`
on the handle alone does not do it, because the pointer leaves the handle the moment the
drag starts.

### Overlays must not be trapped

The root layout wraps pages in a plain `relative` div with **no z-index**. It used to be
`z-10`, which made a stacking context and pinned every `z-50` picker underneath the `z-40`
nav — the Add button was unclickable. The gym screen never showed it because it hides the
nav. Do not put a z-index back on that wrapper.

## The exercise base

`/exercises`, reached from **More**, which is a hub of places (Exercise library, Programs)
above the preferences rather than two buttons under them. Every row carries how many
programs plan it and how many sessions contain it — `getExerciseUsage`, matched on the
name because that is what a one-off log keeps — and **Unused** is a filter chip of its own.
That is the point of the page: finding the typo saved in a hurry from a picker and removing
it. Deleting is a two-step confirm that says what survives, because `exercise_id` is
`ON DELETE SET NULL` everywhere and history and programs keep the name.

The editor's create dialog also refuses near-duplicates: names are compared with all
non-alphanumerics stripped, so `bench-press` finds `Bench Press` and offers to use it
instead. The unique index only catches the case difference.

## The home screen

The program card is the point of the page and sits in the middle of the glass. It is a
**swipeable carousel** (`components/program-carousel.tsx`) over `getProgramsByRecentUse`,
which puts the ★ pinned program first and then orders by the last session started from
each program — so it opens on the pinned one, or else the one being run. Two details that will bite if removed: the
swipe is native `snap-x` scrolling, not a gesture handler, and the card is a **fixed
height** (`h-80`) whatever the program, so nothing below it moves on a swipe. A program
with more days than fit scrolls its day list inside the card.

`Start` on the card goes to **`/start`**, the week: one compact row per day — name, lift
count, last trained, lift names — and freestyle at the bottom. No sets or reps there; it
is a list you scan to pick from, and the whole row is the start button.
Tapping a day on the home card still starts it directly and skips that screen. `/start`
redirects into the open session if there is one, because there is only ever one.

**What's new** (`components/whats-new.tsx`, Oct 2026, his ask): a pop-up over Today (a card
until Nov 2026) listing new features, with a button to More → What's new, shown **once**, to people with a finished workout only. For the next batch, change
`RELEASE` and `ITEMS` there.
The full list lives on **More → What's new** (`app/whats-new/page.tsx`, Nov 2026, his ask): every
shipped feature by date, newest first. Add each release at the top of `RELEASES` and update the
"Latest:" date on its More row (`app/settings/page.tsx`).

The middle home tile is **Sess/time** (`getWeekTime`): time over session count, this week over
last week (Oct 2026, ported from IronLogWeb). The effective-reps-per-muscle drawer holds a **Last
week / This week** switch (`components/muscle-week-switch.tsx`). Since Nov 2026 (ported from
IronLogWeb) it is one list that never slides: both weeks share one muscle order
(`sharedMuscleRows`, zeros for a muscle trained only in the other week), and a sideways swipe
or tab tap only rolls the numbers (`components/animated.tsx`) and glides the bar (`GlideBar`).
The lift screen's ⋯ panel (Last / This workout) works the same way. Do not bring back a
sliding carousel there;
its summary row always reads this week. Hard sets per muscle and Recent workouts are native `<details>` drawers, closed by
default, each with the headline on its summary row so the page reads without opening them.

## Things that will bite

- `sql.query(text, params)` is used for the stats aggregates because `effectiveRepsSQL`
  and `countedSetSQL` are *fragments* — the `sql` helper has no fragment type, so a tagged
  template would send them as string values. Both use bare column names, which resolve to
  `set_logs` because it is the only joined table with them. Only module constants are ever
  interpolated that way.
- `updateSet` takes a partial patch. `rir`/`rpe` cannot use COALESCE for "absent", because
  NULL is a real value for them; they use an explicit `"rir" in patch` flag. Collapsing
  that would wipe a rating on any partial save.
- The rest timer derives remaining time from a stored end timestamp, never by
  decrementing. iOS Safari throttles `setInterval` on a locked phone. There are no
  haptics on iOS Safari either — `navigator.vibrate` is a no-op there and the Web Audio
  beep carries the alert alone. It only works because the AudioContext is created inside
  the tap that starts the timer.
- That end timestamp is mirrored into `localStorage` under `effectivelog.rest`, and the gym
  screens both mount a `RestTimer` that picks it up. React state alone lost the rest the
  moment you walked from a lift back to the session list — which is exactly when you
  look. It is read in an effect, never during render, so the server and the first client
  paint agree; an already-expired rest is dropped rather than restored as "Go".
- The rest length sticks (Dec 2026, his ask, same as IronLogWeb 8f79a42): tapping a preset
  stores it in `effectivelog.rest.pick`, and the auto-start after a logged set uses it until
  another preset is tapped. The settings default only applies before any preset is tapped.
- `saveProgram` deletes and reinserts a program's days. Safe because sessions reference
  `day_id` with ON DELETE SET NULL and keep their own `day_name` snapshot.
- Session duration is computed from `started_at` in SQL, not from a number the browser
  sends, so a phone that slept mid-session still gets it right.

## Ported from iOS, unchanged in spirit

Workout logging, programs with drag-free reorder (↑↓ buttons), history, PRs by Epley
e1RM, per-muscle and per-lift stats, bodyweight, rest timer, the 45-exercise library,
kg/lb. Dropped along with the coach: push notifications (there is a service worker now,
but Vladimir did not ask for push) and `.ironlog` export/import.

The iOS app is still at `~/Documents/IronLog/IronLog/` with uncommitted work in it.
Vladimir asked for it to be left alone — do not commit or push that repo.

## Resuming a finished workout (Nov 21 2026, ported from IronLogWeb)

History → a workout → **Resume workout**. `resumeSession` sets `finished_at = NULL` and
`sessions.resumed_at = now()` (added column, `SCHEMA_VERSION` 4); the date stays. Disabled
while another workout is open. Finishing again adds `now() − resumed_at` to the banked
`duration_seconds`; the gym clock reads `session.clockStartedAt`. `recordPersonalRecords`
deletes the session's own PR rows first so a second finish doesn't double them. Covered at
the end of `npm run smoke`. In What's new (page only; the pop-up was not bumped).
Finish sweeps lifts with nothing logged, so resume lays the program day's missing lifts out
again (`restorePlannedLifts`, Dec 24 2026, from IronLogWeb). Day order first, lifts added
mid-workout after; it reads the day's **current** plan, so a lift swiped away before
finishing returns too. Untouched ones are swept at the next finish. Freestyle sessions and
deleted days have no plan and resume as they were.
