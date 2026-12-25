/**
 * Runs every write and read in lib/db.ts once, against an in-memory PGlite —
 * the same Postgres the phone runs. Catches a query that Neon accepted and
 * PGlite does not, before a person finds it mid-workout.
 *
 *   npm run smoke
 */
import * as db from "../lib/db.ts";
import { getDb } from "../lib/pg.ts";

const t0 = Date.now();
await getDb();
console.log(`opened + schema + seed in ${Date.now() - t0} ms`);

const programs = await db.getPrograms();
console.log(`programs ${programs.length}, exercises ${(await db.getExercises()).length}`);
const day = programs[0].days[0];

const sid = await db.startSession(day.id);
let s = (await db.getSession(sid))!;
const log = s.exercises[0];
await db.updateSet(log.sets[0].id, { weight: 100, reps: 8, rir: 1, isCompleted: true, isWarmup: false, restPauseReps: 0 });
await db.insertCompletedSet(log.id, { weight: 100, reps: 7, rir: 0, isWarmup: false, restPauseReps: 3 });
await db.insertCompletedSet(log.id, { weight: 60, reps: 12, rir: 5, isWarmup: false, restPauseReps: 0 });
await db.saveExerciseLogNotes(log.id, "felt good");
await db.setExerciseLogDone(log.id, true);
const logId2 = await db.addExerciseToSession(sid, null, "Odd Lift", "Biceps");
await db.removeExerciseLog(logId2);
await db.saveSessionNotes(sid, "session note");
const prs = await db.finishSession(sid);
console.log(`finished, PRs: ${prs.map((p) => `${p.exerciseName} ${p.weight}x${p.reps} @${p.achievedAt}`).join(", ")}`);

s = (await db.getSession(sid))!;
console.log(`session startedAt ${s.startedAt} finishedAt ${s.finishedAt} dur ${s.durationSeconds}`);
console.log("previous", (await db.getPreviousSession(s))?.id ?? null);
console.log("active", (await db.getActiveSession())?.id ?? null);
console.log("finished", (await db.getFinishedSessions()).length);
console.log("headline", await db.getHeadline(30));
console.log("weekly", await db.getWeeklyTotals(12));
console.log("weeklyMuscle", JSON.stringify(await db.getWeeklyMuscleTotals(4)));
console.log("muscle", await db.getMuscleTotals(7));
console.log("exercise", await db.getExerciseTotals(30));
console.log("time", await db.getTrainingTime([7, 30, null]));
console.log("weekTime", await db.getWeekTime());
console.log("lastWeekMuscles", await db.getLastWeekMuscleTotals());
console.log("prs", await db.getPersonalRecords());
console.log("last", [...(await db.getLastSessionSets([log.name])).entries()]);
const opts = await db.getLiftSessions(log.name);
console.log("liftSessions", opts);
console.log("inSession", await db.getLiftSetsInSession(log.name, opts[0].sessionId));
console.log("lastDayUse", await db.getLastDayUse(programs[0].id));
console.log("recentUse", (await db.getProgramsByRecentUse()).map((p) => p.name));
console.log("usage sample", Object.values(await db.getExerciseUsage()).filter((u) => u.sessions).length);

const pid = await db.createProgram("Mine", "desc");
await db.updateProgramMeta(pid, "Mine 2", "d2");
const d1 = await db.addProgramDay(pid, "Day 1");
const ex = (await db.getExercises())[0];
await db.saveProgramDay(d1, "Day One", [{ exerciseId: ex.id, name: ex.name, muscleGroup: ex.muscleGroup, plannedSets: 3, plannedReps: 10 }]);
const copy = await db.copyProgramDay(d1);
await db.reorderProgramDays(pid, [copy!, d1]);
await db.deleteProgramDay(copy!);
await db.pinProgram(pid);
await db.unpinProgram(pid);
const dup = await db.duplicateProgram(pid);
await db.reorderPrograms([dup!, pid]);
await db.setProgramHidden(programs[0].id, true);
await db.deleteOwnProgram(dup!);
await db.deleteProgram(pid);
console.log("programDay", (await db.getProgramDay(programs[0].days[1].id))?.day.name);

// "Also works ½": 4 bench sets at 1 RIR → Chest 4 sets, Triceps and Front delts 2.
{
  const sid3 = await db.startSession(null);
  const bench = (await db.getExercises()).find((e) => e.name === "Bench Press")!;
  console.log("bench helpers", bench.secondaryMuscles);
  const l3 = await db.addExerciseToSession(sid3, bench.id, bench.name, bench.muscleGroup);
  const s3 = (await db.getSession(sid3))!;
  console.log("log helpers", s3.exercises.find((e) => e.id === l3)!.secondaryMuscles);
  await db.deleteSet(s3.exercises.find((e) => e.id === l3)!.sets[0].id);
  for (let i = 0; i < 4; i++) await db.insertCompletedSet(l3, { weight: 100, reps: 10, rir: 1, isWarmup: false, restPauseReps: 0 });
  const before = await db.getHeadline(30);
  await db.finishSession(sid3);
  const totals = await db.getMuscleTotals(7);
  const pick = (m: string) => totals.find((t) => t.muscleGroup === m);
  console.log("bench credit", ["Chest", "Triceps", "Front delts"].map((m) => `${m} ${pick(m)?.workingSets} sets ${pick(m)?.effectiveReps} er`).join(" · "));
  const wk = await db.getWeeklyMuscleTotals(1);
  console.log("weekly primary er", wk.rows.filter((r) => r.isPrimary).reduce((n, r) => n + r.effectiveReps, 0),
    "all rows er", wk.rows.reduce((n, r) => n + r.effectiveReps, 0), "headline before", JSON.stringify(before));
  await db.deleteSession(sid3);
}

const eid = await db.addExercise("Zercher Squat", "Quads", true, "", ["Glutes"]);
console.log("dup exercise refused:", (await db.addExercise("zercher squat", "Quads", true)) === null);
await db.updateExercise(eid!, "Zercher Squat", "Glutes", true, "note", ["Quads", "Hamstrings"]);
console.log("zercher", (await db.getExercises()).find((e) => e.id === eid)?.secondaryMuscles);
await db.saveExerciseNote(eid!, "n2");
console.log("note", await db.getExerciseNote("zercher squat"));
await db.deleteExercise(eid!);

await db.updateSettings({ weightUnit: "lb", defaultRestSeconds: 120, trackRir: true });
console.log("settings", await db.getSettings());
await db.addBodyweight(80.5, "2026-10-01");
await db.addBodyweight(81, "2026-10-01");
const bw = await db.getBodyweight();
console.log("bodyweight", bw);
await db.deleteBodyweight(bw[0].id);
const s2 = await db.startSession(null);
const l2 = await db.addExerciseToSession(s2, null, "Curl", "Biceps");
const s2full = (await db.getSession(s2))!;
await db.deleteSet(s2full.exercises[0].sets[0].id);
await db.deleteSession(s2);
console.log("ok", l2.length === 36);

// Resume: reopen the first workout, finish again — duration banked, PRs not doubled.
const before = (await db.getSession(sid))!;
const prBefore = (await db.getPersonalRecords()).length;
console.log("resume blocked by none", await db.resumeSession(sid));
const reopened = (await db.getSession(sid))!;
console.log("resume open", reopened.finishedAt === null, "clock banked",
  Date.now() - new Date(reopened.clockStartedAt).getTime() >= before.durationSeconds * 1000);
const other = await db.startSession(null);
console.log("start while resumed returns it", other === sid);
await db.finishSession(sid);
const after = (await db.getSession(sid))!;
console.log("resume finished", after.finishedAt !== null,
  "duration kept", after.durationSeconds >= before.durationSeconds,
  "PRs not doubled", (await db.getPersonalRecords()).length === prBefore,
  "date kept", after.startedAt === before.startedAt);

// Resume puts the day's untouched lifts back, in day order, added lifts last.
{
  const must = (ok: boolean, what: string) => { if (!ok) throw new Error(what); console.log("ok", what); };
  const names = async (id: string) => (await db.getSession(id))!.exercises.map((e) => e.name);
  const planned = (await db.getProgramDay(day.id))!.day.exercises;
  const id = await db.startSession(day.id);
  const tick = (setId: string) => db.updateSet(setId, { weight: 20, reps: 10, rir: 2, isCompleted: true });
  await tick((await db.getSession(id))!.exercises[1].sets[0].id);
  await db.addExerciseToSession(id, null, "ZZ extra", "Other");
  await tick((await db.getSession(id))!.exercises.at(-1)!.sets[0].id);
  await db.finishSession(id);
  const swept = [planned[1].name, "ZZ extra"].join();
  must((await names(id)).join() === swept, "finish sweeps untouched lifts");
  await db.resumeSession(id);
  const full = (await db.getSession(id))!.exercises;
  must(full.map((e) => e.name).join() === [...planned.map((p) => p.name), "ZZ extra"].join(), "resume shows the whole day in order");
  must(full[1].sets.length === 1 && full[1].sets[0].isCompleted, "logged sets kept");
  must(full[0].sets.length === planned[0].plannedSets && full[0].sets.every((x) => !x.isCompleted), "restored lift has its empty sets");
  await db.finishSession(id);
  must((await names(id)).join() === swept, "second finish sweeps again");
  await db.deleteSession(id);

  const free = await db.startSession(null);
  await db.addExerciseToSession(free, null, "ZZ free", "Other");
  await tick((await db.getSession(free))!.exercises[0].sets[0].id);
  await db.finishSession(free);
  await db.resumeSession(free);
  must((await names(free)).join() === "ZZ free", "freestyle resumes as it was");
  await db.deleteSession(free);
}
