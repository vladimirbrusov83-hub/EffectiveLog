"use client";

import { useEffect, useState } from "react";

/**
 * Registers the service worker (production only — in dev it would outlive the
 * server) and offers a reload when a new version has been downloaded.
 *
 * The new version waits until asked. Reloading on its own could throw away a
 * set half-typed into the sheet, so it is the lifter's tap that swaps it in.
 */
/** Set when Reload is tapped. The first install also fires controllerchange
 *  (clients.claim), and that one must not reload the page. */
let asked = false;

export function ServiceWorkerRegister() {
  const [waiting, setWaiting] = useState<ServiceWorker | null>(null);

  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    let reloading = false;
    const onChange = () => {
      if (asked && !reloading) { reloading = true; window.location.reload(); }
    };

    navigator.serviceWorker.register("/sw.js").then((reg) => {
      const hadController = !!navigator.serviceWorker.controller;
      const watch = (sw: ServiceWorker | null) => {
        if (!sw) return;
        const check = () => {
          // The very first install is not an update — nothing to reload into.
          if (sw.state === "installed" && hadController) setWaiting(sw);
        };
        check();
        sw.addEventListener("statechange", check);
      };
      watch(reg.waiting);
      reg.addEventListener("updatefound", () => watch(reg.installing));
      // Look for a new version whenever the app comes back to the foreground.
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") reg.update().catch(() => {});
      });
    }).catch(() => {});

    navigator.serviceWorker.addEventListener("controllerchange", onChange);
    return () => navigator.serviceWorker.removeEventListener("controllerchange", onChange);
  }, []);

  if (!waiting) return null;
  return (
    <div
      className="fixed inset-x-3 z-50 mx-auto flex max-w-md items-center gap-3 rounded-2xl border
                 border-accent/50 bg-panel px-4 py-3 shadow-lg"
      style={{ top: "calc(0.75rem + env(safe-area-inset-top, 0px))" }}
      role="status"
    >
      <span className="min-w-0 flex-1 text-sm">New version of Effective Log</span>
      <button
        onClick={() => { asked = true; waiting.postMessage("skip-waiting"); }}
        className="min-h-10 shrink-0 rounded-xl bg-accent px-4 text-sm font-semibold text-black"
      >
        Reload
      </button>
    </div>
  );
}
