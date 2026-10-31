"use client";

import { useEffect, useRef, useState } from "react";
import { getFinishedSessions } from "@/lib/db";

/** Change this and ITEMS for the next batch of features; the old value then no
 *  longer matches, so the card shows once more with the new list. */
const RELEASE = "2026-11";
const STORE_KEY = "effectivelog.whatsNew";

const ITEMS = [
  "Today: a new box shows your training time and sessions, this week and last.",
  "Today: swipe the effective reps per muscle box to see last week.",
  "Stats: By week has Intensity, your sets per minute.",
  "Stats: Days & time trained now counts sessions too.",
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
  return (
    <section
      aria-label="New in Effective Log"
      className="rise mb-4 rounded-2xl border border-accent/40 bg-panel px-4 pb-2 pt-3"
    >
      <h2 className="eyebrow text-accent">New in Effective Log</h2>
      <ul className="mt-2 list-disc space-y-1 pl-4 text-sm leading-snug text-ink-dim">
        {ITEMS.map((item) => <li key={item}>{item}</li>)}
      </ul>
      <div className="mt-1 flex justify-end">
        <button
          onClick={() => setShow(false)}
          className="min-h-11 px-2 text-sm font-semibold text-accent"
        >
          Got it
        </button>
      </div>
    </section>
  );
}
