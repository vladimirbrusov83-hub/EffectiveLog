"use client";

import { getProgram } from "@/lib/db";
import { useLive } from "@/lib/live";
import { Loading, NotFound, WithQuery, useId } from "@/components/loading";
import { ProgramPage } from "./program";

export default function Page() {
  return <WithQuery><Inner /></WithQuery>;
}

function Inner() {
  const id = useId("p");
  const program = useLive(async () => (id ? getProgram(id) : null), [id]);
  if (program === undefined) return <Loading />;
  if (!program) return <NotFound what="That program" />;
  return <ProgramPage program={program} />;
}
