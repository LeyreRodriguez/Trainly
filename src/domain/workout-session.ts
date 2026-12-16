import type { ExerciseName, ExerciseTracking } from './exercise';
import type { Id, IsoDateTime } from './ids';
import type { Rpe } from './rpe';

export type SetKind = 'warmup' | 'working';

type WorkoutSetBase = {
  id: Id;
  position: number;
  kind: SetKind;
};

type CompletedSetBase = WorkoutSetBase & {
  status: 'completed';
  completedAt: IsoDateTime;
  /** Actual rest taken after this set, measured by the timer. */
  restSeconds: number | null;
};

/** A logged set of a weight × reps exercise. */
export type CompletedWorkoutSet = CompletedSetBase & {
  /** Load in kg. For bodyweight exercises, the added weight (0 = bodyweight only). */
  weightKg: number;
  reps: number;
  rpe: Rpe | null;
};

/** A logged set of a duration exercise (cardio). */
export type CompletedDurationSet = CompletedSetBase & {
  durationSeconds: number;
};

export type WorkoutSet =
  (WorkoutSetBase & { status: 'pending' }) | CompletedWorkoutSet | CompletedDurationSet;

/** A completed weight × reps set (the only kind that counts for volume and strength). */
export function isWeightSet(set: WorkoutSet): set is CompletedWorkoutSet {
  return set.status === 'completed' && !('durationSeconds' in set);
}

export function isDurationSet(set: WorkoutSet): set is CompletedDurationSet {
  return set.status === 'completed' && 'durationSeconds' in set;
}

export type SessionExercise = {
  id: Id;
  exerciseId: Id;
  /** Snapshot of the name when the session started. */
  exerciseName: ExerciseName;
  position: number;
  targetRepsMin: number;
  targetRepsMax: number;
  targetRestSeconds: number;
  /** Snapshot of how the exercise is logged. */
  tracking: ExerciseTracking;
  /** Planned time per set for duration exercises; null otherwise. */
  targetDurationSeconds: number | null;
  /** Snapshot of the routine exercise details when the session started. */
  notes: string | null;
  sets: WorkoutSet[];
};

type WorkoutSessionBase = {
  id: Id;
  routineId: Id;
  /** Snapshot of the routine name when the session started. */
  routineName: string;
  startedAt: IsoDateTime;
  exercises: SessionExercise[];
};

export type WorkoutSession =
  | (WorkoutSessionBase & { status: 'inProgress' })
  | (WorkoutSessionBase & { status: 'completed'; finishedAt: IsoDateTime })
  | (WorkoutSessionBase & { status: 'discarded'; discardedAt: IsoDateTime });
