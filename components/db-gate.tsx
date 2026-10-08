"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { DB_NAME, getDb } from "@/lib/pg";
import { setRouter } from "@/lib/live";

/**
 * Nothing renders until the database on the phone is open.
 *
 * Two things happen first:
 *
 * - **One tab at a time.** Each tab would run its own copy of Postgres over the
 *   same IndexedDB files, and the last one to write would overwrite the other.
 *   A Web Lock is held for the life of the tab; a second tab gets a notice
 *   instead of the app. The lock goes the moment the first tab closes.
 * - **Persistent storage** is asked for, so the browser does not clear the log
 *   to free space. Installed to the home screen it is granted silently.
 */
type State = "opening" | "ready" | "busy" | "failed";

export function DbGate({ children }: { children: ReactNode }) {
  const router = useRouter();
  setRouter(router);
  const [state, setState] = useState<State>("opening");
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    const open = () =>
      getDb().then(
        () => { if (!cancelled) setState("ready"); },
        (err: unknown) => {
          console.error(err);
          if (!cancelled) { setError(String((err as Error)?.message ?? err)); setState("failed"); }
        },
      );

    navigator.storage?.persist?.().catch(() => {});

    if (!navigator.locks) { open(); return () => { cancelled = true; }; }
    navigator.locks.request(`${DB_NAME}-tab`, { ifAvailable: true }, (lock) => {
      if (!lock) { if (!cancelled) setState("busy"); return; }
      open();
      // Held until the tab closes.
      return new Promise<void>(() => {});
    });
    return () => { cancelled = true; };
  }, []);

  if (state === "ready") return <>{children}</>;
  return <Splash state={state} error={error} />;
}

function Splash({ state, error }: { state: State; error: string }) {
  return (
    <main
      className="mx-auto flex min-h-[100dvh] max-w-md flex-col items-center justify-center px-6 text-center"
      style={{ paddingTop: "env(safe-area-inset-top, 0px)" }}
    >
      <h1 className="display text-5xl font-semibold uppercase">
        Effective <span className="text-accent">Log</span>
      </h1>
      {state === "opening" && (
        <p className="mt-4 animate-pulse text-sm text-ink-dim">Opening your log…</p>
      )}
      {state === "busy" && (
        <>
          <p className="mt-4 text-sm text-ink-dim">
            Effective Log is already open in another tab or window. Close that one, then
            reload this page.
          </p>
          <button
            onClick={() => window.location.reload()}
            className="mt-5 min-h-11 rounded-xl bg-accent px-5 font-semibold text-black"
          >
            Reload
          </button>
        </>
      )}
      {state === "failed" && (
        <>
          <p className="mt-4 text-sm text-ink-dim">
            Your log could not be opened. This happens in private browsing, or when the
            browser blocks site storage.
          </p>
          <p className="mt-2 break-all text-[11px] text-ink-faint">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-5 min-h-11 rounded-xl bg-accent px-5 font-semibold text-black"
          >
            Try again
          </button>
        </>
      )}
    </main>
  );
}
