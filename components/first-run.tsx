"use client";

import { useState, type ReactNode } from "react";
import { getDb } from "@/lib/pg";
import { getSettings, updateSettings } from "@/lib/db";
import { useLive, refresh } from "@/lib/live";
import { EFFECTIVE_REP_THRESHOLD, MAX_COUNTED_RIR } from "@/lib/effective-reps";
import type { WeightUnit } from "@/lib/types";

/**
 * The welcome, shown once on a brand-new log: kg or lb, and what effective
 * reps are. Remembered in the database's meta table, so a restored backup on
 * a fresh phone still shows it once.
 */
async function welcomed(): Promise<boolean> {
  const db = await getDb();
  const r = await db.query("SELECT 1 FROM meta WHERE key = 'welcomed'");
  return r.rows.length > 0;
}

export function FirstRun({ children }: { children: ReactNode }) {
  const done = useLive(welcomed);
  if (done === undefined) return null;
  if (done) return <>{children}</>;
  return <Welcome />;
}

function Welcome() {
  const [unit, setUnit] = useState<WeightUnit>("kg");
  const [busy, setBusy] = useState(false);

  async function start() {
    setBusy(true);
    const settings = await getSettings();
    await updateSettings({ ...settings, weightUnit: unit });
    const db = await getDb();
    await db.query(
      "INSERT INTO meta (key, value) VALUES ('welcomed', now()::text) ON CONFLICT (key) DO NOTHING",
    );
    refresh();
  }

  return (
    <main
      className="mx-auto flex min-h-[100dvh] max-w-md flex-col justify-center px-6 py-8"
      style={{ paddingTop: "calc(2rem + env(safe-area-inset-top, 0px))" }}
    >
      <p className="eyebrow text-accent">Welcome</p>
      <h1 className="display mt-1 text-5xl font-semibold uppercase leading-none">
        Effective <span className="text-accent">Log</span>
      </h1>
      <p className="mt-4 text-base text-ink-dim">
        A training log that counts the reps that build muscle. No account, no server: everything
        you log stays on this phone.
      </p>

      <section className="mt-6 rounded-2xl border border-line bg-panel p-4">
        <h2 className="eyebrow">Effective reps, in short</h2>
        <p className="mt-2 text-sm leading-relaxed text-ink-dim">
          After each set, rate how many more reps you had left: your{" "}
          <span className="text-ink">RIR</span>, reps in reserve. The last {EFFECTIVE_REP_THRESHOLD}{" "}
          reps before failure are the effective ones, so a set scores{" "}
          <span className="text-ink">{EFFECTIVE_REP_THRESHOLD} − RIR</span>. 10 reps with 1 left
          scores 4. A set with more than {MAX_COUNTED_RIR} left is a warm-up and counts for nothing.
        </p>
      </section>

      <section className="mt-4">
        <h2 className="eyebrow">You lift in</h2>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {(["kg", "lb"] as WeightUnit[]).map((u) => (
            <button
              key={u}
              onClick={() => setUnit(u)}
              aria-pressed={unit === u}
              className={`display min-h-14 rounded-xl border text-2xl font-semibold ${
                unit === u ? "border-accent bg-accent text-black" : "border-line-2 bg-panel-2 text-ink-dim"
              }`}
            >
              {u}
            </button>
          ))}
        </div>
      </section>

      <button
        onClick={start}
        disabled={busy}
        className="mt-6 min-h-12 rounded-xl bg-accent px-4 text-base font-semibold text-black disabled:opacity-50"
      >
        Start logging
      </button>
      <p className="mt-3 text-center text-[11px] text-ink-faint">
        Coming from another phone? Start, then restore your backup under More.
      </p>
    </main>
  );
}
