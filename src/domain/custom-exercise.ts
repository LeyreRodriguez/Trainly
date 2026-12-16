import type { Exercise, ExerciseTracking, MuscleGroup } from './exercise';
import type { Id, IsoDateTime } from './ids';

/** Longest name allowed for an exercise you create, in characters. */
export const maxCustomExerciseNameLength = 60;

export type CustomExerciseDraft = {
  /** Text exactly as typed. */
  name: string;
  muscleGroup: MuscleGroup;
  tracking: ExerciseTracking;
};

export type CustomExerciseError = 'emptyName' | 'nameTooLong' | 'duplicateName';

export type CustomExerciseResult =
  { ok: true; exercise: Exercise } | { ok: false; error: CustomExerciseError };

/** An active exercise's name as the user sees it (catalog names already translated). */
export type ExistingExerciseName = { id: Id; name: string };

/** Trims and joins repeated spaces: "  Press   Arnold " → "Press Arnold". */
export function cleanExerciseName(name: string): string {
  return name.trim().replace(/\s+/g, ' ');
}

/** Lowercase without accents, so "Curl Martillo" and "curl martíllo" count as the same name. */
export function comparableName(name: string): string {
  return cleanExerciseName(name)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function validate(
  name: string,
  existing: readonly ExistingExerciseName[],
  ownId: Id | null,
): CustomExerciseError | null {
  if (name.length === 0) {
    return 'emptyName';
  }
  if (name.length > maxCustomExerciseNameLength) {
    return 'nameTooLong';
  }
  const comparable = comparableName(name);
  if (existing.some((other) => other.id !== ownId && comparableName(other.name) === comparable)) {
    return 'duplicateName';
  }
  return null;
}

/** A new exercise of yours. Its name can't repeat any active exercise, catalog ones included. */
export function createCustomExercise(
  draft: CustomExerciseDraft,
  existing: readonly ExistingExerciseName[],
  createId: () => Id,
): CustomExerciseResult {
  const name = cleanExerciseName(draft.name);
  const error = validate(name, existing, null);
  if (error) {
    return { ok: false, error };
  }
  return {
    ok: true,
    exercise: {
      id: createId(),
      name: { kind: 'custom', value: name },
      primaryMuscleGroup: draft.muscleGroup,
      tracking: draft.tracking,
      archivedAt: null,
    },
  };
}

/**
 * Renames an exercise of yours or changes its muscle group. How it's logged never changes,
 * so sets already logged keep making sense. Past workouts keep the name they had.
 */
export function updateCustomExercise(
  exercise: Exercise,
  draft: Omit<CustomExerciseDraft, 'tracking'>,
  existing: readonly ExistingExerciseName[],
): CustomExerciseResult {
  if (exercise.name.kind !== 'custom') {
    throw new Error('Only exercises you created can be edited');
  }
  const name = cleanExerciseName(draft.name);
  const error = validate(name, existing, exercise.id);
  if (error) {
    return { ok: false, error };
  }
  return {
    ok: true,
    exercise: {
      ...exercise,
      name: { kind: 'custom', value: name },
      primaryMuscleGroup: draft.muscleGroup,
    },
  };
}

/** Hides an exercise of yours from the lists. Routines and history that use it keep it. */
export function archiveCustomExercise(exercise: Exercise, archivedAt: IsoDateTime): Exercise {
  if (exercise.name.kind !== 'custom') {
    throw new Error('Only exercises you created can be archived');
  }
  return { ...exercise, archivedAt };
}
