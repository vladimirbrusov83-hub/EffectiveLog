"use client";

import { Suspense, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Page } from "@/components/ui";

/** Holds the screen while a page's first query runs — usually a few
 *  milliseconds, so it is deliberately blank rather than a spinner. */
export function Loading() {
  return <Page><div className="min-h-[60vh]" aria-busy /></Page>;
}

/** An id in the address that is not in this phone's database: a link copied
 *  from someone else's phone, or a workout deleted since. */
export function NotFound({ what = "That page" }: { what?: string }) {
  return (
    <Page>
      <h1 className="display text-4xl font-semibold">Not here</h1>
      <p className="mt-2 text-sm text-ink-dim">
        {what} is not in the log on this device. Links only work on the phone they were
        made on.
      </p>
      <Link href="/" className="mt-4 inline-block text-sm text-accent">Back to Today →</Link>
    </Page>
  );
}

/** One query-string value. Ids from the address are checked to look like a
 *  uuid before they reach a query. */
export function useId(name: string): string | null {
  const v = useSearchParams().get(name);
  return v && /^[0-9a-f-]{36}$/i.test(v) ? v : null;
}

/** A static export renders pages that read the query string on the phone
 *  only; Next requires a Suspense boundary around them for that. */
export function WithQuery({ children }: { children: ReactNode }) {
  return <Suspense fallback={<Loading />}>{children}</Suspense>;
}
