import type { Exercise } from './exercise';
import type { Id, IsoDateTime } from './ids';
import type { Routine } from './routine';
import { isRpe } from './rpe';
import type { SessionExercise, SetKind, WorkoutSession, WorkoutSet } from './workout-session';

export type SessionDependencies = {
  createId: () => Id;
  now: () => IsoDateTime;
};

export function startSessionFromRoutine(
  routine: Routine,
  exercisesById: ReadonlyMap<Id, Exercise>,
  dependencies: SessionDependencies,
): WorkoutSession {
  const exercises = [...routine.exercises]
    .sort((first, second) => first.position - second.position)
    .map((routineExercise, index): SessionExercise => {
      const exercise = exercisesById.get(routineExercise.exerciseId);
      if (!exercise) {
        throw new Error(`Exercise ${routineExercise.exerciseId} not found`);
      }
      return {
        id: dependencies.createId(),
        exerciseId: exercise.id,
        exerciseName: exercise.name,
        position: index,
        targetRepsMin: routineExercise.targetRepsMin,
        targetRepsMax: routineExercise.targetRepsMax,
        targetRestSeconds: routineExercise.targetRestSeconds,
        tracking: exercise.tracking,
        targetDurationSeconds: routineExercise.targetDurationSeconds,
        notes: routineExercise.notes,
        sets: createPendingSets(
          routineExercise.warmupSets,
          routineExercise.workingSets,
          dependencies.createId,
        ),
      };
    });

  return {
    id: dependencies.createId(),
    status: 'inProgress',
    routineId: routine.id,
    routineName: routine.name,
    startedAt: dependencies.now(),
    exercises,
  };
}

function createPendingSets(
  warmupSets: number,
  workingSets: number,
  createId: () => Id,
): WorkoutSet[] {
  const kinds: SetKind[] = [
    ...Array<SetKind>(warmupSets).fill('warmup'),
    ...Array<SetKind>(workingSets).fill('working'),
  ];
  return kinds.map((kind, position) => ({ id: createId(), position, kind, status: 'pending' }));
}

export type SetInput = {
  weightKg: number;
  reps: number;
  rpe: number | null;
};

export type SetValidationError = 'invalidWeight' | 'invalidReps' | 'invalidRpe' | 'invalidDuration';

export type CompleteSetResult =
  { ok: true; set: WorkoutSet } | { ok: false; error: SetValidationError };

export function completeSet(
  set: WorkoutSet,
  input: SetInput,
  completedAt: IsoDateTime,
): CompleteSetResult {
  const { weightKg, reps, rpe } = input;
  if (!Number.isFinite(weightKg) || weightKg < 0) {
    return { ok: false, error: 'invalidWeight' };
  }
  if (!Number.isInteger(reps) || reps <= 0) {
    return { ok: false, error: 'invalidReps' };
  }
  if (rpe !== null && !isRpe(rpe)) {
    return { ok: false, error: 'invalidRpe' };
  }
  return {
    ok: true,
    set: {
      id: set.id,
      position: set.position,
      kind: set.kind,
      status: 'completed',
      weightKg,
      reps,
      rpe,
      completedAt,
      restSeconds: set.status === 'completed' ? set.restSeconds : null,
    },
  };
}

/** Longest cardio set that can be logged: 10 hours. */
const maxDurationMinutes = 600;

/** Logs a duration set (cardio) in whole minutes. */
export function completeDurationSet(
  set: WorkoutSet,
  minutes: number,
  completedAt: IsoDateTime,
): CompleteSetResult {
  if (!Number.isInteger(minutes) || minutes <= 0 || minutes > maxDurationMinutes) {
    return { ok: false, error: 'invalidDuration' };
  }
  return {
    ok: true,
    set: {
      id: set.id,
      position: set.position,
      kind: set.kind,
      status: 'completed',
      durationSeconds: minutes * 60,
      completedAt,
      restSeconds: set.status === 'completed' ? set.restSeconds : null,
    },
  };
}

export function finishSession(session: WorkoutSession, finishedAt: IsoDateTime): WorkoutSession {
  if (session.status !== 'inProgress') {
    throw new Error('Only an in-progress session can be finished');
  }
  return { ...session, status: 'completed', finishedAt };
}

/** Drops a workout started by mistake: it stays out of the history and the progress. */
export function discardSession(session: WorkoutSession, discardedAt: IsoDateTime): WorkoutSession {
  if (session.status !== 'inProgress') {
    throw new Error('Only an in-progress session can be discarded');
  }
  return { ...session, status: 'discarded', discardedAt };
}

export function replaceSet(
  session: WorkoutSession,
  sessionExerciseId: Id,
  updatedSet: WorkoutSet,
): WorkoutSession {
  return {
    ...session,
    exercises: session.exercises.map((exercise) =>
      exercise.id !== sessionExerciseId
        ? exercise
        : {
            ...exercise,
            sets: exercise.sets.map((set) => (set.id === updatedSet.id ? updatedSet : set)),
          },
    ),
  };
}
export function recordRest(set: WorkoutSet, restSeconds: number): WorkoutSet {
  if (set.status !== 'completed') {
    throw new Error('Rest can only be recorded on a completed set');
  }
  return { ...set, restSeconds: Math.max(0, Math.round(restSeconds)) };
}
