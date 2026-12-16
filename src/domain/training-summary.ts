import type { Id, IsoDateTime } from './ids';
import type { Routine } from './routine';
import type { SetKind } from './workout-session';

/** A finished workout with only the data the summaries need. */
export type CompletedWorkout = {
  id: Id;
  routineId: Id;
  startedAt: IsoDateTime;
  finishedAt: IsoDateTime;
  completedSets: { kind: SetKind; weightKg: number; reps: number }[];
};

export type WeeklySummary = {
  sessions: number;
  /** Sum of weight × reps of completed working sets (warm-ups excluded). */
  volumeKg: number;
  trainedSeconds: number;
};

export type DayPeriod = 'morning' | 'afternoon' | 'evening';

/** Average time under load per set, added to the planned rest. */
const workSecondsPerSet = 40;

/** Monday 00:00 in local time of the week that contains `date`. */
export function startOfWeek(date: Date): Date {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const daysSinceMonday = (start.getDay() + 6) % 7;
  start.setDate(start.getDate() - daysSinceMonday);
  return start;
}

/** Totals for the workouts started in the same local week as `now`. */
export function summarizeWeek(workouts: readonly CompletedWorkout[], now: Date): WeeklySummary {
  const weekStart = startOfWeek(now).getTime();
  const thisWeek = workouts.filter(
    (workout) => startOfWeek(new Date(workout.startedAt)).getTime() === weekStart,
  );

  return thisWeek.reduce<WeeklySummary>(
    (summary, workout) => ({
      sessions: summary.sessions + 1,
      volumeKg:
        summary.volumeKg +
        workout.completedSets
          .filter((set) => set.kind === 'working')
          .reduce((volume, set) => volume + set.weightKg * set.reps, 0),
      trainedSeconds:
        summary.trainedSeconds +
        Math.max(0, (Date.parse(workout.finishedAt) - Date.parse(workout.startedAt)) / 1000),
    }),
    { sessions: 0, volumeKg: 0, trainedSeconds: 0 },
  );
}

/**
 * Consecutive weeks with at least one workout, counting back from the current week.
 * A current week without workouts doesn't break the streak until it ends.
 */
export function weekStreak(workoutStarts: readonly IsoDateTime[], now: Date): number {
  const trainedWeeks = new Set(
    workoutStarts.map((startedAt) => startOfWeek(new Date(startedAt)).getTime()),
  );
  const week = startOfWeek(now);
  if (!trainedWeeks.has(week.getTime())) {
    week.setDate(week.getDate() - 7);
  }
  let streak = 0;
  while (trainedWeeks.has(week.getTime())) {
    streak++;
    week.setDate(week.getDate() - 7);
  }
  return streak;
}

export type NextSession = { routine: Routine; isPlannedToday: boolean };

/**
 * What "Tu próxima sesión" shows: today's first planned workout that isn't done yet
 * (a plan is done when a workout of that routine finished today); otherwise the rotation.
 * Plans of routines that no longer exist are skipped.
 */
export function pickNextSession(
  routines: readonly Routine[],
  lastRoutineId: Id | null,
  todaysPlannedRoutineIds: readonly Id[],
  todaysCompletedRoutineIds: readonly Id[],
): NextSession | null {
  const completed = [...todaysCompletedRoutineIds];
  for (const routineId of todaysPlannedRoutineIds) {
    const doneIndex = completed.indexOf(routineId);
    if (doneIndex !== -1) {
      completed.splice(doneIndex, 1);
      continue;
    }
    const routine = routines.find((candidate) => candidate.id === routineId);
    if (routine) {
      return { routine, isPlannedToday: true };
    }
  }
  const routine = pickNextRoutine(routines, lastRoutineId);
  return routine ? { routine, isPlannedToday: false } : null;
}

/** The routine after the last one trained, in list order; the first one otherwise. */
export function pickNextRoutine(
  routines: readonly Routine[],
  lastRoutineId: Id | null,
): Routine | null {
  if (routines.length === 0) {
    return null;
  }
  const lastIndex = routines.findIndex((routine) => routine.id === lastRoutineId);
  return lastIndex === -1 ? routines[0] : routines[(lastIndex + 1) % routines.length];
}

/** Rough duration: every set (warm-ups included) takes its rest plus ~40 s of work. */
export function estimateRoutineMinutes(routine: Routine): number {
  const seconds = routine.exercises.reduce(
    (total, exercise) =>
      total +
      (exercise.warmupSets + exercise.workingSets) *
        (exercise.targetRestSeconds + workSecondsPerSet),
    0,
  );
  return Math.max(5, Math.round(seconds / 60 / 5) * 5);
}

export function dayPeriod(now: Date): DayPeriod {
  const hour = now.getHours();
  if (hour >= 6 && hour < 14) {
    return 'morning';
  }
  if (hour >= 14 && hour < 21) {
    return 'afternoon';
  }
  return 'evening';
}
