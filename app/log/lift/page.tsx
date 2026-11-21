"use client";

import { useEffect } from "react";
import {
  getExerciseNote, getLastSessionSets, getLiftSessions, getLiftSetsInSession,
  getLastWeekMuscleTotals, getMuscleTotals, getPreviousSession, getSession, getSettings,
  type MuscleTotals,
} from "@/lib/db";
import { effectiveRepsByMuscle } from "@/lib/effective-reps";
import { go, useLive } from "@/lib/live";
import { routes } from "@/lib/routes";
import { Loading, NotFound, WithQuery, useId } from "@/components/loading";
import { ExerciseScreen } from "./exercise";

/**
 * One lift of a live session — where sets are actually tracked.
 *
 * It is reached by tapping a row on `/log`, but it is a real page and can be
 * landed on directly (a back button, a restored tab), so it repeats the
 * finished-session guard rather than trusting the list screen to have run it.
 */
export default function ExerciseLogPage() {
  return <WithQuery><Inner /></WithQuery>;
}

function Inner() {
  const id = useId("s");
  const logId = useId("l");
  // `&from=<session id>` swaps the left column to a workout picked from the
  // lift's history instead of the most recent one.
  const fromId = useId("from");

  const data = useLive(async () => {
    const session = id ? await getSession(id) : null;
    if (!session || session.finishedAt) return { session };
    const index = session.exercises.findIndex((e) => e.id === logId);
    if (index === -1) return { session, index };
    const log = session.exercises[index];
    const [settings, latest, picked, liftSessions, note, previous, lastWeek, thisWeek] = await Promise.all([
      getSettings(),
      getLastSessionSets([log.name]),
      fromId ? getLiftSetsInSession(log.name, fromId) : Promise.resolve(undefined),
      getLiftSessions(log.name),
      getExerciseNote(log.name),
      getPreviousSession(session),
      getLastWeekMuscleTotals(),
      getMuscleTotals("week", session.id),
    ]);
    return { session, index, log, settings, latest, picked, liftSessions, note, previous, lastWeek, thisWeek };
  }, [id, logId, fromId]);

  const finished = !!data?.session?.finishedAt;
  useEffect(() => { if (finished && id) go(routes.history(id), true); }, [finished, id]);

  if (!data || finished) return <Loading />;
  const { session, index, log, settings, latest, picked, liftSessions, note, previous, lastWeek, thisWeek } = data;
  if (!session || !log || index === undefined || !settings || !latest || !liftSessions) {
    return <NotFound what="That lift" />;
  }
  const last = picked ?? latest.get(log.name.toLowerCase());
  // The muscles this workout trains, main then helpers, in lift order —
  // the week's numbers for what is being trained now, not every muscle.
  const trained = [...new Set(session.exercises.flatMap((e) => [e.muscleGroup, ...e.secondaryMuscles]))];
  const weekRows = (rows: MuscleTotals[] | undefined) => trained.map((m) => rows?.find((r) => r.muscleGroup === m)
    ?? { muscleGroup: m, workingSets: 0, hardSets: 0, effectiveReps: 0, sessions: 0 });

  return (
    <ExerciseScreen
      key={log.id}
      sessionId={session.id}
      dayName={session.dayName}
      startedAt={session.clockStartedAt}
      log={log}
      index={index}
      total={session.exercises.length}
      settings={settings}
      last={last}
      lastId={picked ? fromId : null}
      liftSessions={liftSessions}
      note={note ?? null}
      byMuscle={effectiveRepsByMuscle(session.exercises)}
      previous={previous ? {
        dayName: previous.dayName,
        startedAt: previous.startedAt,
        byMuscle: effectiveRepsByMuscle(previous.exercises),
      } : null}
      lastWeek={weekRows(lastWeek)}
      thisWeek={weekRows(thisWeek)}
      muscleShared={session.exercises.some((e) =>
        e.id !== log.id
        && (e.muscleGroup === log.muscleGroup || e.secondaryMuscles.includes(log.muscleGroup))
        && e.sets.some((s) => s.isCompleted))}
    />
  );
}
