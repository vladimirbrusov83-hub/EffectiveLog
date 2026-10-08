"use client";

import { getExercises, getProgram } from "@/lib/db";
import { useLive } from "@/lib/live";
import { Loading, NotFound, WithQuery, useId } from "@/components/loading";
import { DayEditor } from "./day";

export default function Page() {
  return <WithQuery><Inner /></WithQuery>;
}

function Inner() {
  const id = useId("p");
  const dayId = useId("d");
  const data = useLive(
    async () => Promise.all([id ? getProgram(id) : null, getExercises()]),
    [id],
  );
  if (!data) return <Loading />;
  const [program, library] = data;
  const day = program?.days.find((d) => d.id === dayId);
  if (!program || !day) return <NotFound what="That day" />;
  // Keyed by day so moving between days starts a fresh draft.
  return <DayEditor key={day.id} program={program} day={day} library={library} />;
}
