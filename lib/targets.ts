/**
 * Reference bands from "Hypertrophy Training — Principles That Work"
 * (2026 Reference Edition, rev3), Vladimir's own document. Section 4 (Volume),
 * Section 5 (Effective Reps), Section 8 (Intensity) and the Quick Reference.
 *
 * These describe where a week or a session landed. They are the only "targets"
 * in the app and they never turn into a suggested load — the app still records
 * what happened and counts it; this is the ruler it is counted against.
 */

/** Hard working sets per muscle per week. */
export const WEEKLY_SETS_FLOOR = 5;          // below this: maintains at best
export const WEEKLY_SETS_LOW = 10;           // productive range
export const WEEKLY_SETS_HIGH = 16;

/** Effective reps per muscle per session, "conservative end for most". */
export const SESSION_ER_LOW = 20;
export const SESSION_ER_HIGH = 40;

/** Max effective working sets per muscle in one session. */
export const SESSION_SETS_MAX = 10;

/** Sessions per muscle per week. */
export const FREQUENCY_TARGET = 2;

/** A set counts as "hard" when it finished within this many reps of failure. */
export const HARD_SET_MAX_RIR = 3;

export type Band = "none" | "below" | "low" | "in" | "above";

/** Where a weekly set count sits against the paper's floor and productive range. */
export function weeklySetBand(sets: number): Band {
  if (sets <= 0) return "none";
  if (sets < WEEKLY_SETS_FLOOR) return "below";
  if (sets < WEEKLY_SETS_LOW) return "low";
  if (sets <= WEEKLY_SETS_HIGH) return "in";
  return "above";
}

/**
 * Personal effective-rep targets, set per muscle on More → Targets. One number
 * each, for a workout and for a week; null keeps the paper's default. A target
 * T reads like the paper's 20–40: green from T up to 2×T, amber under it or
 * past double, red under half.
 */
export type MuscleTargets = Record<string, { session: number | null; weekly: number | null }>;

export type ErTarget = { low: number; high: number; custom: boolean };

/** Per-week default when none is set: the per-session floor, twice a week. */
export const WEEKLY_ER_LOW = SESSION_ER_LOW * FREQUENCY_TARGET;

const range = (low: number, custom: boolean): ErTarget => ({ low, high: low * 2, custom });

export function sessionErTarget(muscle: string, targets?: MuscleTargets): ErTarget {
  const t = targets?.[muscle]?.session;
  return t ? range(t, true) : { low: SESSION_ER_LOW, high: SESSION_ER_HIGH, custom: false };
}

export function weeklyErTarget(muscle: string, targets?: MuscleTargets): ErTarget {
  const t = targets?.[muscle]?.weekly;
  return t ? range(t, true) : range(WEEKLY_ER_LOW, false);
}

const DEFAULT_SESSION: ErTarget = { low: SESSION_ER_LOW, high: SESSION_ER_HIGH, custom: false };

/** Where effective reps for one muscle sit against a target (default: 20–40 per session). */
export function sessionErBand(er: number, t: ErTarget = DEFAULT_SESSION): Band {
  if (er <= 0) return "none";
  if (er < t.low / 2) return "below";
  if (er < t.low) return "low";
  if (er <= t.high) return "in";
  return "above";
}

/** Short wording for the footnotes under the coloured numbers. */
export function targetNote(targets: MuscleTargets | undefined, kind: "session" | "weekly"): string {
  const any = Object.values(targets ?? {}).some((t) => t[kind]);
  const def = kind === "session"
    ? `${SESSION_ER_LOW}–${SESSION_ER_HIGH} per muscle per workout`
    : `${WEEKLY_ER_LOW}–${WEEKLY_ER_LOW * 2} per muscle per week`;
  return any ? `your targets (More → Targets), ${def} for the rest` : def;
}

export const BAND_LABEL: Record<Band, string> = {
  none: "nothing logged",
  below: "below floor",
  low: "under range",
  in: "in range",
  above: "over range",
};
