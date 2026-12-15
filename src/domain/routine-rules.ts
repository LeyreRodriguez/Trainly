import type { Id, IsoDateTime } from './ids';
import type { Routine, RoutineExercise } from './routine';

/** Longest exercise details text allowed, in characters. */
export const maxExerciseNotesLength = 500;

export type RoutineExerciseDraft = {
  /** Set when the exercise already exists in the routine being edited. */
  id?: Id;
  exerciseId: Id;
  warmupSets: number;
  workingSets: number;
  targetRepsMin: number;
  targetRepsMax: number;
  targetRestSeconds: number;
  /** Text exactly as typed in the editor. Can be empty. */
  notes: string;
};

export type RoutineDraft = {
  name: string;
  exercises: RoutineExerciseDraft[];
};

export const defaultRoutineExercise: Omit<RoutineExerciseDraft, 'id' | 'exerciseId'> = {
  warmupSets: 1,
  workingSets: 3,
  targetRepsMin: 8,
  targetRepsMax: 12,
  targetRestSeconds: 90,
  notes: '',
};

export type RoutineValidationError =
  'emptyName' | 'noExercises' | 'invalidSets' | 'invalidReps' | 'invalidRest' | 'notesTooLong';

export type RoutineResult =
  { ok: true; routine: Routine } | { ok: false; error: RoutineValidationError };

type RoutineDependencies = { createId: () => Id; now: () => IsoDateTime };

/** Trims the details text and turns an empty one into null. */
export function normalizeExerciseNotes(notes: string): string | null {
  const trimmed = notes.trim();
  return trimmed.length > 0 ? trimmed : null;
}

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
  if (exercise.notes.trim().length > maxExerciseNotesLength) {
    return 'notesTooLong';
  }
  return null;
}

/** Rules shared by creating and editing: a name, at least one exercise, valid numbers. */
function validateDraft(draft: RoutineDraft): RoutineValidationError | null {
  if (draft.name.trim().length === 0) {
    return 'emptyName';
  }
  if (draft.exercises.length === 0) {
    return 'noExercises';
  }
  for (const exercise of draft.exercises) {
    const error = validateExercise(exercise);
    if (error) {
      return error;
    }
  }
  return null;
}

/**
 * Turns the draft exercises into routine exercises, in the draft order.
 * An exercise keeps its id only if it already belonged to the routine; any other gets a new one.
 */
function toRoutineExercises(
  drafts: readonly RoutineExerciseDraft[],
  existingIds: ReadonlySet<Id>,
  createId: () => Id,
): RoutineExercise[] {
  return drafts.map(({ id, notes, ...exercise }, position) => ({
    ...exercise,
    id: id !== undefined && existingIds.has(id) ? id : createId(),
    position,
    notes: normalizeExerciseNotes(notes),
  }));
}

export function createRoutine(
  draft: RoutineDraft,
  dependencies: RoutineDependencies,
): RoutineResult {
  const error = validateDraft(draft);
  if (error) {
    return { ok: false, error };
  }

  const now = dependencies.now();
  return {
    ok: true,
    routine: {
      id: dependencies.createId(),
      name: draft.name.trim(),
      createdAt: now,
      updatedAt: now,
      archivedAt: null,
      exercises: toRoutineExercises(draft.exercises, new Set(), dependencies.createId),
    },
  };
}

/** Applies the editor's changes to an existing routine. Its id and creation date never change. */
export function updateRoutine(
  routine: Routine,
  draft: RoutineDraft,
  dependencies: RoutineDependencies,
): RoutineResult {
  const error = validateDraft(draft);
  if (error) {
    return { ok: false, error };
  }

  const existingIds = new Set(routine.exercises.map((exercise) => exercise.id));
  return {
    ok: true,
    routine: {
      ...routine,
      name: draft.name.trim(),
      updatedAt: dependencies.now(),
      exercises: toRoutineExercises(draft.exercises, existingIds, dependencies.createId),
    },
  };
}

/** Prepares a saved routine to be edited: exercises in order, empty notes as ''. */
export function routineToDraft(routine: Routine): RoutineDraft {
  return {
    name: routine.name,
    exercises: [...routine.exercises]
      .sort((first, second) => first.position - second.position)
      .map((exercise) => ({
        id: exercise.id,
        exerciseId: exercise.exerciseId,
        warmupSets: exercise.warmupSets,
        workingSets: exercise.workingSets,
        targetRepsMin: exercise.targetRepsMin,
        targetRepsMax: exercise.targetRepsMax,
        targetRestSeconds: exercise.targetRestSeconds,
        notes: exercise.notes ?? '',
      })),
  };
}
