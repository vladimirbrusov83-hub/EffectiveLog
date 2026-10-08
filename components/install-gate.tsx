"use client";

import { useEffect, useState, type ReactNode } from "react";

/**
 * On iPhone, install first.
 *
 * iOS keeps a Safari tab's storage and the home-screen app's storage apart.
 * Someone who logs a week in a tab and then adds the app to the home screen
 * opens an empty log. So in Safari the first screen says "Add to Home Screen
 * first", before any database is created, and someone who carries on in the
 * tab anyway gets a standing reminder on Today (<SafariTabWarning>). Backup and
 * restore is the bridge for anyone caught by it.
 *
 * Only iOS/iPadOS outside the installed app. Android and desktop browsers keep
 * one storage for both, so they go straight in.
 */
const SKIP_KEY = "effectivelog.useInSafari";

function isIos(): boolean {
  const ua = navigator.userAgent;
  return /iPhone|iPad|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

function isInstalled(): boolean {
  return (navigator as Navigator & { standalone?: boolean }).standalone === true
    || window.matchMedia("(display-mode: standalone)").matches;
}

/** True in an iOS browser tab, false in the installed app and everywhere else. */
export function useIosTab(): boolean | null {
  const [v, setV] = useState<boolean | null>(null);
  useEffect(() => { setV(isIos() && !isInstalled()); }, []);
  return v;
}

export function InstallGate({ children }: { children: ReactNode }) {
  const iosTab = useIosTab();
  const [skipped, setSkipped] = useState<boolean | null>(null);
  useEffect(() => {
    try { setSkipped(localStorage.getItem(SKIP_KEY) === "1"); } catch { setSkipped(false); }
  }, []);

  if (iosTab === null || skipped === null) return null;
  if (!iosTab || skipped) return <>{children}</>;

  return (
    <main
      className="mx-auto flex min-h-[100dvh] max-w-md flex-col justify-center px-6"
      style={{ paddingTop: "env(safe-area-inset-top, 0px)" }}
    >
      <h1 className="display text-5xl font-semibold uppercase leading-none">
        Effective <span className="text-accent">Log</span>
      </h1>
      <p className="mt-4 text-base text-ink-dim">
        Add it to your Home Screen first. On iPhone, the app on your Home Screen and this Safari
        tab keep <span className="text-ink">separate logs</span>, and your workouts belong in the app.
      </p>

      <ol className="mt-6 space-y-3">
        <Step n={1}>
          Tap <ShareIcon /> <span className="text-ink">Share</span> in Safari&apos;s toolbar.
        </Step>
        <Step n={2}>
          Scroll down and tap <span className="text-ink">Add to Home Screen</span>.
        </Step>
        <Step n={3}>
          Open <span className="text-ink">Effective Log</span> from your Home Screen.
        </Step>
      </ol>

      <button
        onClick={() => {
          try { localStorage.setItem(SKIP_KEY, "1"); } catch { /* this visit only */ }
          setSkipped(true);
        }}
        className="mt-8 min-h-11 self-center text-sm text-ink-faint underline"
      >
        Just looking — use it in Safari
      </button>
    </main>
  );
}

function Step({ n, children }: { n: number; children: ReactNode }) {
  return (
    <li className="flex items-start gap-3 rounded-2xl border border-line bg-panel px-4 py-3">
      <span className="display text-2xl font-semibold leading-none text-accent">{n}</span>
      <span className="text-sm leading-relaxed text-ink-dim">{children}</span>
    </li>
  );
}

function ShareIcon() {
  return (
    <svg className="inline-block -translate-y-0.5 text-accent" width="16" height="16" viewBox="0 0 24 24"
         fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
         aria-hidden>
      <path d="M12 3v12M8 7l4-4 4 4M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7" />
    </svg>
  );
}

/** The reminder on Today for anyone who chose to stay in the Safari tab. */
export function SafariTabWarning() {
  const iosTab = useIosTab();
  if (!iosTab) return null;
  return (
    <p className="mb-4 rounded-2xl border border-warn/40 bg-warn/10 px-4 py-3 text-sm text-ink-dim">
      <span className="font-semibold text-warn">You are in a Safari tab.</span> What you log here
      will not appear in the Home Screen app. To move it later, export a backup under More.
    </p>
  );
}
