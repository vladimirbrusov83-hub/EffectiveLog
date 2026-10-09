"use client";

import { useState } from "react";

/**
 * Shares the app itself — always the home address, never the page you are on
 * (those carry ids from this phone's log that mean nothing on another phone).
 * The share sheet where there is one (phones), otherwise the link is copied.
 * The preview picture people see is public/og.png, set in the layout.
 */
export const APP_URL = "https://effective-log.vercel.app";
const SHARE = {
  title: "Effective Log",
  text: "A free training log that counts the reps that build muscle. No account — your data stays on your phone.",
  url: APP_URL,
};

export function ShareApp({ className = "" }: { className?: string }) {
  const [copied, setCopied] = useState(false);

  async function share() {
    if (navigator.share) {
      try { await navigator.share(SHARE); } catch { /* closed the sheet */ }
      return;
    }
    try {
      await navigator.clipboard.writeText(SHARE.url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt("Copy this link:", SHARE.url);
    }
  }

  return (
    <button
      onClick={share}
      className={`flex min-h-16 w-full items-center gap-3 overflow-hidden rounded-2xl border
                  border-accent/50 bg-accent-soft pl-2 pr-4 text-left active:bg-accent/20 ${className}`}
    >
      {/* The same picture a shared link shows, so it is clear what gets sent. */}
      <img
        src="/og.png"
        alt=""
        width={96}
        height={50}
        className="h-[50px] w-[96px] shrink-0 rounded-lg border border-line object-cover"
      />
      <span className="min-w-0 flex-1">
        <span className="display block truncate text-xl font-semibold">
          {copied ? "Link copied" : "Share Effective Log"}
        </span>
        <span className="block truncate text-[11px] text-ink-faint">
          Send the app to a training partner
        </span>
      </span>
      <svg className="shrink-0 text-accent" width="20" height="20" viewBox="0 0 24 24" fill="none"
           stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M12 3v12M8 7l4-4 4 4M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7" />
      </svg>
    </button>
  );
}
