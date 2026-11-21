/**
 * Builds and seeds the database on the phone. Runs on every open.
 *
 * The schema is idempotent (IF NOT EXISTS / ADD COLUMN IF NOT EXISTS), so a
 * phone that installed an older version upgrades itself by simply running it
 * again. That is the only migration path there is — nobody runs a db:push on
 * somebody else's phone — so changes here may only ADD: a new table, a new
 * column with a default. Never rename, drop or reshape.
 *
 * The 45 exercises and 3 preset programs are seeded once, the first time, and
 * never again: a person who deletes "Pec Deck" should not see it come back.
 */
import type { PGlite, Transaction } from "@electric-sql/pglite";
import { EXERCISES, PROGRAMS, SECONDARY_MUSCLES } from "./seed";

export const SCHEMA = `
-- Effective Log schema. Runs inside the browser every time the app opens
-- (lib/schema.ts). Idempotent — safe to re-run, and it must stay that way:
-- there is no migration step on other people's phones. Only ever ADD here.
--
-- One person per phone, so there is no users table and no ownership column.
-- 'settings' is a one-row table for that reason: id is fixed at 1.

CREATE TABLE IF NOT EXISTS settings (
  id                   int PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  weight_unit          text NOT NULL DEFAULT 'kg' CHECK (weight_unit IN ('kg','lb')),
  default_rest_seconds int  NOT NULL DEFAULT 90,
  track_rir            boolean NOT NULL DEFAULT true
);

INSERT INTO settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS bodyweight_entries (
  id     uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  date   date NOT NULL DEFAULT current_date,
  weight double precision NOT NULL
);

CREATE INDEX IF NOT EXISTS bodyweight_date_idx ON bodyweight_entries (date DESC);

-- The exercise library. 'is_preset' marks the 45 seeded rows so the library
-- screen can separate them from ones typed in later; it does not protect them.
CREATE TABLE IF NOT EXISTS exercises (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name         text NOT NULL,
  muscle_group text NOT NULL,
  is_compound  boolean NOT NULL DEFAULT false,
  notes        text NOT NULL DEFAULT '',
  is_preset    boolean NOT NULL DEFAULT false,
  created_at   timestamptz NOT NULL DEFAULT now()
);

-- Case-insensitive, so "bench press" cannot be added next to "Bench Press".
-- This is also what makes the exercise seed idempotent.
CREATE UNIQUE INDEX IF NOT EXISTS exercises_name_key ON exercises (lower(name));

/* ------------------------------------------------------------- programs */

CREATE TABLE IF NOT EXISTS programs (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name        text NOT NULL,
  description text NOT NULL DEFAULT '',
  is_pinned   boolean NOT NULL DEFAULT false,
  is_preset   boolean NOT NULL DEFAULT false,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS programs_preset_name_key
  ON programs (lower(name)) WHERE is_preset;

-- The Programs page: a preset can be hidden (folded to one line) since presets
-- cannot be deleted, and the list is ordered by hand. position is NULL until
-- the list is first dragged, and NULLs sort last by created_at, so a new
-- program lands at the bottom without every insert having to number itself.
ALTER TABLE programs ADD COLUMN IF NOT EXISTS is_hidden boolean NOT NULL DEFAULT false;
ALTER TABLE programs ADD COLUMN IF NOT EXISTS position int;

CREATE TABLE IF NOT EXISTS program_days (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  program_id uuid NOT NULL REFERENCES programs (id) ON DELETE CASCADE,
  name       text NOT NULL,
  position   int  NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS program_days_program_idx ON program_days (program_id, position);

-- Which day this one was copied from, so the program editor can cap copies at
-- MAX_DAY_COPIES per original. A copy of a copy points at the original.
ALTER TABLE program_days
  ADD COLUMN IF NOT EXISTS copied_from uuid REFERENCES program_days (id) ON DELETE SET NULL;

-- exercise_id is SET NULL rather than CASCADE: deleting a lift from the library
-- should not silently delete it out of every program that planned it. The row
-- keeps its own name so the day still reads correctly afterwards.
CREATE TABLE IF NOT EXISTS planned_exercises (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  day_id        uuid NOT NULL REFERENCES program_days (id) ON DELETE CASCADE,
  exercise_id   uuid REFERENCES exercises (id) ON DELETE SET NULL,
  name          text NOT NULL,
  muscle_group  text NOT NULL DEFAULT 'Other',
  position      int  NOT NULL DEFAULT 0,
  planned_sets  int  NOT NULL DEFAULT 3,
  planned_reps  int  NOT NULL DEFAULT 10
);

CREATE INDEX IF NOT EXISTS planned_exercises_day_idx ON planned_exercises (day_id, position);

/* ------------------------------------------------------------- sessions */

-- A session snapshots the program and day names it was started from. Rename a
-- program later and history still reads the way it happened.
CREATE TABLE IF NOT EXISTS sessions (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  started_at       timestamptz NOT NULL DEFAULT now(),
  finished_at      timestamptz,
  day_name         text NOT NULL DEFAULT 'Workout',
  program_name     text NOT NULL DEFAULT '',
  program_id       uuid REFERENCES programs (id) ON DELETE SET NULL,
  day_id           uuid REFERENCES program_days (id) ON DELETE SET NULL,
  duration_seconds int  NOT NULL DEFAULT 0,
  notes            text NOT NULL DEFAULT ''
);

-- Set when a finished workout is reopened from History; finishing again adds
-- the time since then to duration_seconds and clears it.
ALTER TABLE sessions ADD COLUMN IF NOT EXISTS resumed_at timestamptz;

CREATE INDEX IF NOT EXISTS sessions_started_idx ON sessions (started_at DESC);

-- At most one unfinished session. Starting a workout while another is open is
-- a mistake, not a feature, and the partial index says so in the database
-- rather than in whichever screen happens to check.
CREATE UNIQUE INDEX IF NOT EXISTS sessions_one_active_key
  ON sessions ((finished_at IS NULL)) WHERE finished_at IS NULL;

CREATE TABLE IF NOT EXISTS exercise_logs (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id    uuid NOT NULL REFERENCES sessions (id) ON DELETE CASCADE,
  exercise_id   uuid REFERENCES exercises (id) ON DELETE SET NULL,
  name          text NOT NULL,
  muscle_group  text NOT NULL DEFAULT 'Other',
  position      int  NOT NULL DEFAULT 0,
  notes         text NOT NULL DEFAULT '',
  planned_sets  int  NOT NULL DEFAULT 0,
  planned_reps  int  NOT NULL DEFAULT 0,
  is_done       boolean NOT NULL DEFAULT false
);

-- "Done" on the exercise screen: the lift is finished for today and its row
-- on the session list turns green. Added after the table existed, hence ALTER.
ALTER TABLE exercise_logs ADD COLUMN IF NOT EXISTS is_done boolean NOT NULL DEFAULT false;

-- "Also works ½": muscles a lift trains besides its main one. Each set counts
-- as half a set (and half its effective reps) for every muscle listed here.
-- Edited on the library row and snapshotted, like muscle_group, into program
-- rows and logged lifts so history keeps its credit if the library row goes.
ALTER TABLE exercises         ADD COLUMN IF NOT EXISTS secondary_muscles text[] NOT NULL DEFAULT '{}';
ALTER TABLE planned_exercises ADD COLUMN IF NOT EXISTS secondary_muscles text[] NOT NULL DEFAULT '{}';
ALTER TABLE exercise_logs     ADD COLUMN IF NOT EXISTS secondary_muscles text[] NOT NULL DEFAULT '{}';

CREATE INDEX IF NOT EXISTS exercise_logs_session_idx ON exercise_logs (session_id, position);
CREATE INDEX IF NOT EXISTS exercise_logs_name_idx ON exercise_logs (lower(name));

-- Real columns, not a jsonb blob: the stats page aggregates reps and rir in
-- SQL, and effective reps are derived from them on every row.
--
-- 'rir' is NULL for "not rated", never -1 as the iOS app stored it. Effective
-- reps of a set with no rating are unknown, and NULL is the only value that
-- keeps them out of a SUM instead of counting as zero or as six.
--
-- The range is 0-5 where 5 means "5 or more left" — the easy-set case. It has
-- to be reachable or no set can ever score zero effective reps.
CREATE TABLE IF NOT EXISTS set_logs (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  exercise_log_id uuid NOT NULL REFERENCES exercise_logs (id) ON DELETE CASCADE,
  set_number      int  NOT NULL,
  weight          double precision NOT NULL DEFAULT 0,
  reps            int  NOT NULL DEFAULT 0,
  rir             int  CHECK (rir IS NULL OR (rir >= 0 AND rir <= 5)),
  rpe             double precision CHECK (rpe IS NULL OR (rpe >= 1 AND rpe <= 10)),
  notes           text NOT NULL DEFAULT '',
  is_completed    boolean NOT NULL DEFAULT false,
  is_warmup       boolean NOT NULL DEFAULT false
);

-- Rest-pause: the total reps of the mini-sets after the activation set. 'reps'
-- and 'rir' describe the activation set; every mini-set rep scores in full.
-- NOT NULL DEFAULT 0 on purpose — effectiveRepsSQL adds it straight on, and a
-- NULL here would void the whole sum. Added after the table existed, hence ALTER.
ALTER TABLE set_logs ADD COLUMN IF NOT EXISTS rest_pause_reps int NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS set_logs_log_idx ON set_logs (exercise_log_id, set_number);

/* ---------------------------------------------------------------- records */

CREATE TABLE IF NOT EXISTS personal_records (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  exercise_name text NOT NULL,
  exercise_id   uuid REFERENCES exercises (id) ON DELETE SET NULL,
  weight        double precision NOT NULL,
  reps          int NOT NULL,
  achieved_at   timestamptz NOT NULL DEFAULT now(),
  session_id    uuid REFERENCES sessions (id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS personal_records_name_idx
  ON personal_records (lower(exercise_name), achieved_at DESC);

-- Personal effective-rep targets, one row per muscle that has one (More →
-- Targets). NULL keeps the paper's default for that column.
CREATE TABLE IF NOT EXISTS muscle_targets (
  muscle     text PRIMARY KEY,
  session_er int CHECK (session_er IS NULL OR session_er > 0),
  weekly_er  int CHECK (weekly_er IS NULL OR weekly_er > 0)
);

CREATE TABLE IF NOT EXISTS meta (
  key   text PRIMARY KEY,
  value text NOT NULL
);
`;

/** Bumped whenever SCHEMA gains something; stored in meta for the backup file. */
export const SCHEMA_VERSION = 4;

export async function applySchema(db: PGlite): Promise<void> {
  await db.exec(SCHEMA);
  const seeded = await db.query("SELECT 1 FROM meta WHERE key = 'seeded'");
  if (seeded.rows.length === 0) {
    await db.transaction(async (tx) => {
      await seed(tx);
      await tx.query("INSERT INTO meta (key, value) VALUES ('seeded', now()::text)");
    });
  }
  const helpers = await db.query("SELECT 1 FROM meta WHERE key = 'secondaries_v1'");
  if (helpers.rows.length === 0) {
    await db.transaction(async (tx) => {
      await fillSecondaries(tx);
      await tx.query("INSERT INTO meta (key, value) VALUES ('secondaries_v1', now()::text)");
    });
  }
  await db.query(
    `INSERT INTO meta (key, value) VALUES ('schema_version', $1)
     ON CONFLICT (key) DO UPDATE SET value = excluded.value`,
    [String(SCHEMA_VERSION)],
  );
}

async function seed(tx: Transaction): Promise<void> {
  for (const [name, muscle, compound] of EXERCISES) {
    await tx.query(
      `INSERT INTO exercises (name, muscle_group, is_compound, is_preset)
       VALUES ($1, $2, $3, true) ON CONFLICT (lower(name)) DO NOTHING`,
      [name, muscle, compound],
    );
  }
  for (const program of PROGRAMS) {
    const p = await tx.query<{ id: string }>(
      `INSERT INTO programs (name, description, is_preset) VALUES ($1, $2, true) RETURNING id`,
      [program.name, program.description],
    );
    const programId = p.rows[0].id;
    for (const [dayIndex, [dayName, exercises]] of program.days.entries()) {
      const d = await tx.query<{ id: string }>(
        `INSERT INTO program_days (program_id, name, position) VALUES ($1, $2, $3) RETURNING id`,
        [programId, dayName, dayIndex],
      );
      const dayId = d.rows[0].id;
      for (const [i, [name, sets, reps]] of exercises.entries()) {
        // Looked up by name so the planned row keeps a real foreign key.
        const lib = await tx.query<{ id: string; muscle_group: string }>(
          "SELECT id, muscle_group FROM exercises WHERE lower(name) = lower($1)", [name],
        );
        await tx.query(
          `INSERT INTO planned_exercises
             (day_id, exercise_id, name, muscle_group, position, planned_sets, planned_reps)
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [dayId, lib.rows[0]?.id ?? null, name, lib.rows[0]?.muscle_group ?? "Other", i, sets, reps],
        );
      }
    }
  }
}

/**
 * Gives the preset lifts their "Also works ½" muscles, once per phone (flag
 * `meta.secondaries_v1`). Phones that installed before the column existed get
 * it here too, since `seed` never runs again — and that includes their logged
 * history, so past bench sets start crediting triceps. Only rows still empty
 * are touched, and the flag keeps it from running twice: a helper someone
 * cleared stays cleared. A secondary equal to the row's own main muscle is
 * dropped (the counting ignores it anyway).
 */
async function fillSecondaries(tx: Transaction): Promise<void> {
  const map = JSON.stringify(
    Object.entries(SECONDARY_MUSCLES).map(([name, sec]) => ({ name, sec })),
  );
  const fill = (table: string, match: string) => tx.query(
    `UPDATE ${table} t
        SET secondary_muscles = ARRAY(SELECT x FROM unnest(m.sec) AS x WHERE x <> t.muscle_group)
       FROM json_to_recordset($1::json) AS m(name text, sec text[])
      WHERE ${match} AND t.secondary_muscles = '{}'`,
    [map],
  );
  await fill("exercises", "lower(t.name) = lower(m.name) AND t.is_preset");
  await fill("planned_exercises", "lower(t.name) = lower(m.name)");
  await fill("exercise_logs", "lower(t.name) = lower(m.name)");
}
