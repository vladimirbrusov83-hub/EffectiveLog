/**
 * The database, running inside the browser.
 *
 * Effective Log has no server. Postgres itself (PGlite, compiled to WebAssembly)
 * runs on the phone and keeps its files in the browser's IndexedDB, so the
 * training log never leaves the device. Every query in lib/db.ts was written for
 * Neon, and `sql` below keeps Neon's shape so they run here word for word:
 *
 *   await sql`SELECT … WHERE id = ${id}`         → rows
 *   await sql.query("SELECT … $1", [value])       → rows
 *   await sql.transaction([sql`…`, sql`…`])       → all or nothing
 *
 * A tagged template is lazy — it runs when awaited — which is what lets
 * `sql.transaction` collect several of them first and run them as one.
 */
import type { PGlite } from "@electric-sql/pglite";
import { applySchema } from "./schema";

export const DB_NAME = "effective-log";

let ready: Promise<PGlite> | undefined;

/** The phone's own time zone, so "days trained" and week starts follow the
 *  calendar on the wall rather than UTC. */
function deviceTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
}

/** Postgres prints `2026-10-08 17:38:19.395-05`; Safari's Date parser wants
 *  `2026-10-08T17:38:19.395-05:00`. Every timestamp leaves the database in the
 *  second form so `new Date(x)` works on every phone. */
export function isoTimestamp(text: string): string {
  return text.replace(" ", "T").replace(/([+-]\d\d)$/, "$1:00");
}

async function open(dataDir: string | undefined): Promise<PGlite> {
  const { PGlite, types } = await import("@electric-sql/pglite");
  const db = await PGlite.create({
    dataDir,
    relaxedDurability: false,
    parsers: {
      [types.TIMESTAMPTZ]: isoTimestamp,
      [types.TIMESTAMP]: isoTimestamp,
      // A calendar date stays a plain YYYY-MM-DD string, as Neon returned it.
      [types.DATE]: (text: string) => text,
    },
  });
  const tz = deviceTimeZone().replace(/'/g, "");
  try {
    await db.exec(`SET TimeZone = '${tz}'`);
  } catch {
    await db.exec(`SET TimeZone = 'UTC'`);
  }
  await applySchema(db);
  return db;
}

/** The one database for this page. In the browser it lives in IndexedDB; under
 *  Node (the effective-reps check) it is in memory and gone afterwards. */
export function getDb(): Promise<PGlite> {
  if (!ready) {
    const inBrowser = typeof window !== "undefined" && typeof indexedDB !== "undefined";
    ready = open(inBrowser ? `idb://${DB_NAME}` : undefined);
    ready.catch(() => { ready = undefined; });
  }
  return ready;
}

/**
 * Writes everything to IndexedDB now. Single queries are flushed by PGlite
 * itself; after a big transaction (a restore) a reload a moment later lost the
 * lot in testing, so those wait for this before saying they are done.
 */
export async function flush(): Promise<void> {
  if (ready) await (await ready).syncToFs();
}

/** Throws the database away and opens it again — used after a restore. */
export async function closeDb(): Promise<void> {
  const db = ready ? await ready.catch(() => undefined) : undefined;
  ready = undefined;
  await db?.close();
}

type Rows = Record<string, unknown>[];

class Query implements PromiseLike<Rows> {
  constructor(readonly text: string, readonly params: unknown[]) {}
  run(): Promise<Rows> {
    return getDb().then((db) => db.query(this.text, this.params)).then((r) => r.rows as Rows);
  }
  then<A = Rows, B = never>(
    ok?: ((rows: Rows) => A | PromiseLike<A>) | null,
    fail?: ((err: unknown) => B | PromiseLike<B>) | null,
  ): Promise<A | B> {
    return this.run().then(ok, fail);
  }
}

type Sql = {
  (strings: TemplateStringsArray, ...values: unknown[]): Query;
  query(text: string, params?: unknown[]): Promise<Rows>;
  transaction(queries: Query[]): Promise<Rows[]>;
};

export const sql: Sql = Object.assign(
  (strings: TemplateStringsArray, ...values: unknown[]) => {
    let text = strings[0];
    for (let i = 0; i < values.length; i++) text += `$${i + 1}${strings[i + 1]}`;
    return new Query(text, values);
  },
  {
    query: (text: string, params: unknown[] = []) => new Query(text, params).run(),
    transaction: async (queries: Query[]) => {
      const db = await getDb();
      const out = await db.transaction(async (tx) => {
        const rows: Rows[] = [];
        for (const q of queries) rows.push((await tx.query(q.text, q.params)).rows as Rows);
        return rows;
      });
      // Make sure it is in IndexedDB before anyone moves on — see flush().
      await db.syncToFs();
      return out;
    },
  },
);
