"use client";

import { useEffect } from "react";
import { getExercises, getSession, getSettings } from "@/lib/db";
import { go, useLive } from "@/lib/live";
import { routes } from "@/lib/routes";
import { Loading, NotFound, WithQuery, useId } from "@/components/loading";
import { Workout } from "./workout";

export default function LogPage() {
  return <WithQuery><Inner /></WithQuery>;
}

function Inner() {
  const id = useId("s");
  // Last session's sets are not loaded here — they belong to one lift, and that
  // is a screen of its own.
  const data = useLive(
    async () => Promise.all([id ? getSession(id) : null, getSettings(), getExercises()]),
    [id],
  );
  const session = data?.[0];
  // A finished session is read-only; its page is the history entry.
  const finished = !!session?.finishedAt;
  useEffect(() => { if (finished && id) go(routes.history(id), true); }, [finished, id]);

  if (!data || finished) return <Loading />;
  const [, settings, library] = data;
  if (!session) return <NotFound what="That workout" />;
  return <Workout session={session} settings={settings} library={library} />;
}
