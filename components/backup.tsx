"use client";

import Link from "next/link";
import { backupStatus } from "@/lib/backup";
import { useLive } from "@/lib/live";

export function ago(iso: string): string {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  return `${days} days ago`;
}

/** "Last backup 3 days ago" — the detail line on the More row. */
export function BackupAge() {
  const s = useLive(backupStatus);
  if (!s) return <>&nbsp;</>;
  return <>{s.last ? `Last backup ${ago(s.last)}` : "Never backed up"}</>;
}

/**
 * The reminder on Today. Only shows once there is a finished workout to lose
 * and a week has gone by without a backup — the log lives on this phone and
 * nowhere else.
 */
export function BackupNudge() {
  const s = useLive(backupStatus);
  if (!s?.due) return null;
  return (
    <Link
      href="/backup"
      className="rise mb-4 flex items-center gap-3 rounded-2xl border border-warn/40 bg-warn/10 px-4 py-3"
    >
      <span className="min-w-0 flex-1 text-sm">
        <span className="font-semibold text-warn">
          {s.last ? `Last backup ${ago(s.last)}.` : "Not backed up yet."}
        </span>{" "}
        <span className="text-ink-dim">Your log lives only on this phone.</span>
      </span>
      <span className="shrink-0 text-sm font-semibold text-accent">Back up →</span>
    </Link>
  );
}
