"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { getFinishedSessions } from "@/lib/db";

/** Change this and ITEMS for the next batch of features; the old value then no
 *  longer matches, so the card shows once more with the new list. */
const RELEASE = "2026-12-12";
const STORE_KEY = "effectivelog.whatsNew";

const ITEMS = [
  "Rest timer: the time you tap now sticks until you tap another one.",
  "Gym screen: + ½ muscle under the lift name sets what else it works, mid-workout.",
  "History: open a finished workout and tap Resume workout to add more.",
];

/**
 * A short list of new features on Today, shown once. It is marked as seen the
 * moment it appears, not when it is closed, so leaving the screen also ends it.
 * Someone with no finished workout has nothing to compare with, so a new user
 * never gets it. Stored in localStorage rather than `meta`, because restoring a
 * backup replaces `meta` and would bring the card back.
 */
export function WhatsNew() {
  const [show, setShow] = useState(false);
  const checked = useRef(false);

  useEffect(() => {
    if (checked.current) return;
    checked.current = true;
    let seen = true;
    try {
      seen = localStorage.getItem(STORE_KEY) === RELEASE;
      if (!seen) localStorage.setItem(STORE_KEY, RELEASE);
    } catch { /* storage blocked — it could not stay gone, so never show it */ }
    if (seen) return;
    getFinishedSessions(1).then(
      (finished) => { if (finished.length > 0) setShow(true); },
      (err) => { console.error(err); },
    );
  }, []);

  if (!show) return null;
  // A pop-up over Today (Nov 2026, his ask), not an inline card.
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="New in Effective Log"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4"
      onClick={() => setShow(false)}
    >
      <section
        onClick={(e) => e.stopPropagation()}
        className="rise w-full max-w-sm rounded-2xl border border-accent/40 bg-panel px-4 pb-3 pt-4"
      >
        <h2 className="eyebrow text-accent">New in Effective Log</h2>
        <ul className="mt-2 list-disc space-y-1.5 pl-4 text-sm leading-snug text-ink-dim marker:text-accent">
          {ITEMS.map((item) => <li key={item}>{item}</li>)}
        </ul>
        <div className="mt-4 flex gap-2">
          <button
            onClick={() => setShow(false)}
            className="min-h-11 flex-1 rounded-xl border border-line-2 bg-panel-2 px-3 text-sm font-semibold text-ink"
          >
            Got it
          </button>
          <Link
            href="/whats-new"
            onClick={() => setShow(false)}
            className="flex min-h-11 flex-1 items-center justify-center rounded-xl bg-accent px-3
                       text-sm font-semibold text-black"
          >
            See what&apos;s new
          </Link>
        </div>
      </section>
    </div>
  );
}
