"use client";

import { useState, useTransition } from "react";
import { resetMuscleTargets, setMuscleTarget } from "@/app/actions";
import { Button, Panel } from "@/components/ui";
import { MUSCLE_GROUPS } from "@/lib/types";
import {
  type MuscleTargets, SESSION_ER_HIGH, SESSION_ER_LOW, WEEKLY_ER_LOW,
} from "@/lib/targets";

const MUSCLES = MUSCLE_GROUPS.filter((m) => m !== "Other");

type Draft = Record<string, { session: string; weekly: string }>;

function toDraft(targets: MuscleTargets): Draft {
  return Object.fromEntries(MUSCLES.map((m) => [m, {
    session: targets[m]?.session ? String(targets[m].session) : "",
    weekly: targets[m]?.weekly ? String(targets[m].weekly) : "",
  }]));
}

/**
 * One number per muscle for a workout and one for a week. Blank keeps the
 * paper's default (shown as the placeholder). Saved as each field is left,
 * so there is no Save button to forget.
 */
export function TargetsForm({ targets }: { targets: MuscleTargets }) {
  const [draft, setDraft] = useState(() => toDraft(targets));
  const [pending, startTransition] = useTransition();
  const [saved, setSaved] = useState<string | null>(null);
  const anySet = MUSCLES.some((m) => draft[m].session || draft[m].weekly);

  function edit(muscle: string, kind: "session" | "weekly", value: string) {
    setDraft((d) => ({ ...d, [muscle]: { ...d[muscle], [kind]: value.replace(/\D/g, "") } }));
  }

  function save(muscle: string) {
    const row = draft[muscle];
    const before = targets[muscle];
    if ((row.session || null) === (before?.session ? String(before.session) : null)
      && (row.weekly || null) === (before?.weekly ? String(before.weekly) : null)) return;
    startTransition(async () => {
      await setMuscleTarget(muscle, row.session, row.weekly);
      setSaved(muscle);
    });
  }

  function reset() {
    if (!confirm("Clear every target and go back to the defaults?")) return;
    startTransition(async () => {
      await resetMuscleTargets();
      setDraft(toDraft({}));
      setSaved(null);
    });
  }

  const field =
    "tnum min-h-11 w-full rounded-lg border border-line-2 bg-panel-2 px-2 text-center " +
    "text-base text-ink outline-none placeholder:text-ink-faint focus:border-accent";

  return (
    <>
      <Panel className="rise mb-3">
        <p className="text-xs leading-relaxed text-ink-dim">
          Set how many effective reps you are aiming for, per muscle. Numbers turn{" "}
          <span className="text-good">green</span> once you reach yours and stay green up to
          double it; <span className="text-warn">amber</span> means under it (or past double),{" "}
          <span className="text-bad">red</span> under half. Leave a box blank to keep the
          default: {SESSION_ER_LOW}–{SESSION_ER_HIGH} a workout, {WEEKLY_ER_LOW} a week.
        </p>
      </Panel>

      <Panel className="rise rise-1">
        <div className="grid grid-cols-[1fr_76px_76px] items-end gap-2 pb-2">
          <span className="eyebrow">Muscle</span>
          <span className="eyebrow text-center">Workout</span>
          <span className="eyebrow text-center">Week</span>
        </div>
        <ul className="divide-y divide-line/60">
          {MUSCLES.map((m) => (
            <li key={m} className="grid grid-cols-[1fr_76px_76px] items-center gap-2 py-1.5">
              <span className="min-w-0 truncate text-sm">
                {m}
                {saved === m && !pending && <span className="ml-1.5 text-[11px] text-good">saved</span>}
              </span>
              <input
                inputMode="numeric"
                aria-label={`${m} effective reps per workout`}
                className={field}
                placeholder={String(SESSION_ER_LOW)}
                value={draft[m].session}
                onChange={(e) => edit(m, "session", e.target.value)}
                onBlur={() => save(m)}
              />
              <input
                inputMode="numeric"
                aria-label={`${m} effective reps per week`}
                className={field}
                placeholder={String(WEEKLY_ER_LOW)}
                value={draft[m].weekly}
                onChange={(e) => edit(m, "weekly", e.target.value)}
                onBlur={() => save(m)}
              />
            </li>
          ))}
        </ul>
      </Panel>

      {anySet && (
        <div className="mt-3">
          <Button onClick={reset} disabled={pending} className="w-full">Reset to defaults</Button>
        </div>
      )}
    </>
  );
}
