"use client";

import { getExerciseUsage, getExercises } from "@/lib/db";
import { useLive } from "@/lib/live";
import { Loading } from "@/components/loading";
import { Library } from "./library";

export default function ExercisesPage() {
  const data = useLive(() => Promise.all([getExercises(), getExerciseUsage()]));
  if (!data) return <Loading />;
  const [exercises, usage] = data;
  return <Library exercises={exercises} usage={usage} />;
}
