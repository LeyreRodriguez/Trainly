import type { Id, IsoDateTime } from './ids';
import { type CompletedSession, estimatedOneRepMax } from './progress';
import { isDurationSet, isWeightSet } from './workout-session';

export type DatedValue = { value: number; date: IsoDateTime };

/** Your bests with one exercise, from finished workouts only. */
export type ExerciseRecord = {
  /** Workouts in which you logged at least one set of it. */
  sessions: number;
  lastTrainedAt: IsoDateTime | null;
  /** Heaviest set (any kind, warm-ups included: it was lifted), with its reps. */
  heaviest: (DatedValue & { reps: number }) | null;
  /** Best estimated 1RM of a working set. */
  bestOneRepMax: DatedValue | null;
  /** Cardio: longest single set, in minutes. */
  longestMinutes: DatedValue | null;
};

/**
 * Picks your records. Ties keep the earliest date (when you first reached it);
 * a heavier set always wins, and at the same weight the one with more reps.
 */
export function exerciseRecord(
  sessions: readonly CompletedSession[],
  exerciseId: Id,
): ExerciseRecord {
  const record: ExerciseRecord = {
    sessions: 0,
    lastTrainedAt: null,
    heaviest: null,
    bestOneRepMax: null,
    longestMinutes: null,
  };
  const ordered = [...sessions].sort((first, second) =>
    first.startedAt.localeCompare(second.startedAt),
  );
  for (const session of ordered) {
    const sets = session.exercises
      .filter((exercise) => exercise.exerciseId === exerciseId)
      .flatMap((exercise) => exercise.sets);
    const logged = sets.filter((set) => set.status === 'completed');
    if (logged.length === 0) {
      continue;
    }
    record.sessions++;
    record.lastTrainedAt = session.startedAt;
    const date = session.startedAt;
    for (const set of logged) {
      if (isWeightSet(set)) {
        const { heaviest } = record;
        if (
          !heaviest ||
          set.weightKg > heaviest.value ||
          (set.weightKg === heaviest.value && set.reps > heaviest.reps)
        ) {
          record.heaviest = { value: set.weightKg, reps: set.reps, date };
        }
        if (set.kind === 'working') {
          const oneRepMax = estimatedOneRepMax(set.weightKg, set.reps);
          if (!record.bestOneRepMax || oneRepMax > record.bestOneRepMax.value) {
            record.bestOneRepMax = { value: oneRepMax, date };
          }
        }
      } else if (isDurationSet(set)) {
        const minutes = Math.round(set.durationSeconds / 60);
        if (!record.longestMinutes || minutes > record.longestMinutes.value) {
          record.longestMinutes = { value: minutes, date };
        }
      }
    }
  }
  return record;
}
