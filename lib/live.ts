"use client";

/**
 * What replaced the server: pages load their own data on the phone and reload
 * it whenever something is saved.
 *
 * IronLogWeb's server actions called `revalidatePath` after a write and
 * `redirect` to move on. Here the actions call `refresh()` — every mounted
 * `useLive` reruns its loader — and `go()`, which drives the Next router.
 */
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { useRouter } from "next/navigation";

let version = 0;
const listeners = new Set<() => void>();

/** Something was saved: every screen on show reloads what it displays. */
export function refresh(): void {
  version++;
  for (const l of listeners) l();
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => { listeners.delete(l); };
}

/**
 * Runs `load` on mount, when `deps` change, and after every `refresh()`.
 * The previous result stays on screen while a reload runs, so saving a set
 * never blanks the page. `undefined` means the first load has not finished.
 */
export function useLive<T>(load: () => Promise<T>, deps: unknown[] = []): T | undefined {
  const v = useSyncExternalStore(subscribe, () => version, () => 0);
  const [data, setData] = useState<T | undefined>(undefined);
  const loadRef = useRef(load);
  loadRef.current = load;

  useEffect(() => {
    let live = true;
    loadRef.current().then(
      (d) => { if (live) setData(d); },
      (err) => { console.error(err); },
    );
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [v, ...deps]);

  return data;
}

type Router = ReturnType<typeof useRouter>;
let router: Router | null = null;

/** Set once by <DbGate>, which sits inside the app router. */
export function setRouter(r: Router): void {
  router = r;
}

/** Navigate from an action. `replace` keeps the step out of Back history. */
export function go(href: string, replace = false): void {
  if (!router) { window.location.assign(href); return; }
  if (replace) router.replace(href);
  else router.push(href);
}
