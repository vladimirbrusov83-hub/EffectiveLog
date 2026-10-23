/**
 * Backup and restore: the whole log as one JSON file.
 *
 * The log lives only on this phone, so this file is the only way to move it to
 * a new phone, from a Safari tab into the installed app, or back after iOS
 * clears site data. It is every row of every table, as the database holds it.
 *
 * Restoring **replaces** everything — there is no merge. Columns are matched by
 * name, so a file from an older version restores into a newer one: a column
 * the file does not have takes its default.
 */
import { flush, getDb } from "./pg";
import { SCHEMA_VERSION } from "./schema";

export const BACKUP_APP = "effective-log";

/** Parents before children, which is the insert order. Delete runs in reverse. */
const TABLES = [
  "settings",
  "muscle_targets",
  "bodyweight_entries",
  "exercises",
  "programs",
  "program_days",
  "planned_exercises",
  "sessions",
  "exercise_logs",
  "set_logs",
  "personal_records",
] as const;

type Table = (typeof TABLES)[number];
type Row = Record<string, unknown>;

export type Backup = {
  app: typeof BACKUP_APP;
  schemaVersion: number;
  exportedAt: string;
  tables: Partial<Record<Table, Row[]>>;
};

export type BackupSummary = {
  exportedAt: string;
  sessions: number;
  sets: number;
  programs: number;
  exercises: number;
  bodyweight: number;
  firstWorkout: string | null;
  lastWorkout: string | null;
};

export async function exportBackup(): Promise<Backup> {
  const db = await getDb();
  const tables: Backup["tables"] = {};
  for (const t of TABLES) {
    tables[t] = (await db.query<Row>(`SELECT * FROM ${t}`)).rows;
  }
  return {
    app: BACKUP_APP,
    schemaVersion: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    tables,
  };
}

export function backupFileName(date = new Date()): string {
  const d = date.toLocaleDateString("en-CA"); // YYYY-MM-DD on the phone's calendar
  return `effective-log-${d}.json`;
}

/** Throws a readable message when the file is not an Effective Log backup. */
export function parseBackup(text: string): Backup {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error("That file is not a backup — it is not even JSON.");
  }
  const b = data as Backup;
  if (!b || b.app !== BACKUP_APP || typeof b.tables !== "object" || !b.tables) {
    throw new Error("That file is not an Effective Log backup.");
  }
  if (typeof b.schemaVersion === "number" && b.schemaVersion > SCHEMA_VERSION) {
    throw new Error("That backup comes from a newer version of the app. Reload to update, then try again.");
  }
  for (const t of Object.keys(b.tables)) {
    if (!(TABLES as readonly string[]).includes(t) || !Array.isArray(b.tables[t as Table])) {
      throw new Error(`That backup has a table this app does not know: ${t}.`);
    }
  }
  return b;
}

export function summarize(b: Backup): BackupSummary {
  const sessions = (b.tables.sessions ?? []).filter((s) => s.finished_at);
  const starts = sessions.map((s) => String(s.started_at)).sort();
  return {
    exportedAt: b.exportedAt,
    sessions: sessions.length,
    sets: (b.tables.set_logs ?? []).filter((s) => s.is_completed).length,
    programs: (b.tables.programs ?? []).length,
    exercises: (b.tables.exercises ?? []).length,
    bodyweight: (b.tables.bodyweight_entries ?? []).length,
    firstWorkout: starts[0] ?? null,
    lastWorkout: starts[starts.length - 1] ?? null,
  };
}

/** Wipes this phone's log and loads the backup in its place, all or nothing. */
export async function restoreBackup(b: Backup): Promise<void> {
  const db = await getDb();
  await db.transaction(async (tx) => {
    for (const t of [...TABLES].reverse()) await tx.query(`DELETE FROM ${t}`);
    for (const t of TABLES) {
      const rows = b.tables[t];
      if (!rows || rows.length === 0) continue;
      const known = (await tx.query<{ column_name: string }>(
        `SELECT column_name FROM information_schema.columns WHERE table_name = $1`, [t],
      )).rows.map((r) => r.column_name);
      const present = new Set(rows.flatMap((r) => Object.keys(r)));
      const cols = known.filter((c) => present.has(c)).map((c) => `"${c}"`).join(", ");
      await tx.query(
        `INSERT INTO ${t} (${cols})
         SELECT ${cols} FROM json_populate_recordset(NULL::${t}, $1::json)`,
        [JSON.stringify(rows)],
      );
    }
    // The settings row must exist whatever the file held.
    await tx.query("INSERT INTO settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING");
  });
  await flush();
}

/* ------------------------------------------------- when the last backup was */

export async function getLastBackup(): Promise<string | null> {
  const db = await getDb();
  const r = await db.query<{ value: string }>("SELECT value FROM meta WHERE key = 'last_backup'");
  return r.rows[0]?.value ?? null;
}

export async function markBackedUp(): Promise<void> {
  const db = await getDb();
  await db.query(
    `INSERT INTO meta (key, value) VALUES ('last_backup', $1)
     ON CONFLICT (key) DO UPDATE SET value = excluded.value`,
    [new Date().toISOString()],
  );
}

/** When the nudge on Today should show: there is something worth losing and
 *  it has gone 7 days without a backup (counted from the first finished
 *  workout when there has never been one). */
export const BACKUP_NUDGE_DAYS = 7;

export async function backupStatus(): Promise<{ last: string | null; due: boolean }> {
  const db = await getDb();
  const last = await getLastBackup();
  const first = (await db.query<{ first: string | null }>(
    "SELECT min(finished_at) AS first FROM sessions WHERE finished_at IS NOT NULL",
  )).rows[0]?.first ?? null;
  if (!first) return { last, due: false };
  const since = new Date(last ?? first).getTime();
  return { last, due: Date.now() - since > BACKUP_NUDGE_DAYS * 86_400_000 };
}
