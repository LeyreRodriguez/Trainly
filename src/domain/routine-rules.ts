import type { Id, IsoDateTime } from './ids';
import type { Routine, RoutineExercise } from './routine';

export type RoutineExerciseDraft = {
  exerciseId: Id;
  warmupSets: number;
  workingSets: number;
  targetRepsMin: number;
  targetRepsMax: number;
  targetRestSeconds: number;
};

export type RoutineDraft = {
  name: string;
  exercises: RoutineExerciseDraft[];
};

export const defaultRoutineExercise: Omit<RoutineExerciseDraft, 'exerciseId'> = {
  warmupSets: 1,
  workingSets: 3,
  targetRepsMin: 8,
  targetRepsMax: 12,
  targetRestSeconds: 90,
};

export type RoutineValidationError =
  'emptyName' | 'noExercises' | 'invalidSets' | 'invalidReps' | 'invalidRest';

export type CreateRoutineResult =
  { ok: true; routine: Routine } | { ok: false; error: RoutineValidationError };

function validateExercise(exercise: RoutineExerciseDraft): RoutineValidationError | null {
  const { warmupSets, workingSets, targetRepsMin, targetRepsMax, targetRestSeconds } = exercise;
  if (!Number.isInteger(warmupSets) || warmupSets < 0) {
    return 'invalidSets';
  }
  if (!Number.isInteger(workingSets) || workingSets < 1) {
    return 'invalidSets';
  }
  if (!Number.isInteger(targetRepsMin) || targetRepsMin < 1 || targetRepsMax < targetRepsMin) {
    return 'invalidReps';
  }
  if (!Number.isInteger(targetRestSeconds) || targetRestSeconds < 0) {
    return 'invalidRest';
  }
  return null;
}

export function createRoutine(
  draft: RoutineDraft,
  dependencies: { createId: () => Id; now: () => IsoDateTime },
): CreateRoutineResult {
  const name = draft.name.trim();
  if (name.length === 0) {
    return { ok: false, error: 'emptyName' };
  }
  if (draft.exercises.length === 0) {
    return { ok: false, error: 'noExercises' };
  }
  for (const exercise of draft.exercises) {
    const error = validateExercise(exercise);
    if (error) {
      return { ok: false, error };
    }
  }

  const now = dependencies.now();
  return {
    ok: true,
    routine: {
      id: dependencies.createId(),
      name,
      createdAt: now,
      updatedAt: now,
      archivedAt: null,
      exercises: draft.exercises.map((exercise, position): RoutineExercise => ({
        id: dependencies.createId(),
        position,
        ...exercise,
      })),
    },
  };
}
