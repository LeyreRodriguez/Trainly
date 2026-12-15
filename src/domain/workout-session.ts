import type { ExerciseName } from './exercise';
import type { Id, IsoDateTime } from './ids';
import type { Rpe } from './rpe';

export type SetKind = 'warmup' | 'working';

type WorkoutSetBase = {
  id: Id;
  position: number;
  kind: SetKind;
};

export type WorkoutSet =
  | (WorkoutSetBase & { status: 'pending' })
  | (WorkoutSetBase & {
      status: 'completed';
      /** Load in kg. For bodyweight exercises, the added weight (0 = bodyweight only). */
      weightKg: number;
      reps: number;
      rpe: Rpe | null;
      completedAt: IsoDateTime;
      /** Actual rest taken after this set, measured by the timer. */
      restSeconds: number | null;
    });

export type SessionExercise = {
  id: Id;
  exerciseId: Id;
  /** Snapshot of the name when the session started. */
  exerciseName: ExerciseName;
  position: number;
  targetRepsMin: number;
  targetRepsMax: number;
  targetRestSeconds: number;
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

export type CompletedWorkoutSet = Extract<WorkoutSet, { status: 'completed' }>;
