"use client";

import { Analytics as VercelAnalytics } from "@vercel/analytics/react";

/* Vercel Web Analytics: anonymous page-view counts, no cookies. It sees which
   screen was opened, never anything from the log. The query string is dropped
   before sending, so ids like /log?s=… never leave the phone either — every
   workout counts as one "/log" view. Offline the script simply fails to load,
   which is fine. */
export function Analytics() {
  return (
    <VercelAnalytics
      beforeSend={(event) => ({ ...event, url: event.url.split("?")[0] })}
    />
  );
}
