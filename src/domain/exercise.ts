import type { Id, IsoDateTime } from './ids';

export type MuscleGroup =
  | 'chest'
  | 'back'
  | 'shoulders'
  | 'biceps'
  | 'triceps'
  | 'quads'
  | 'hamstrings'
  | 'glutes'
  | 'calves'
  | 'core'
  | 'cardio';

/** Every muscle group, in the order the app lists them. */
export const muscleGroups: readonly MuscleGroup[] = [
  'chest',
  'back',
  'shoulders',
  'biceps',
  'triceps',
  'quads',
  'hamstrings',
  'glutes',
  'calves',
  'core',
  'cardio',
];

/** What an exercise is done with. */
export type Equipment =
  | 'barbell'
  | 'dumbbell'
  | 'machine'
  | 'cable'
  | 'smith'
  | 'kettlebell'
  | 'bodyweight'
  | 'band'
  | 'cardioMachine'
  | 'other';

/** Every kind of equipment, in the order the app lists them. */
export const equipmentTypes: readonly Equipment[] = [
  'barbell',
  'dumbbell',
  'machine',
  'cable',
  'smith',
  'kettlebell',
  'bodyweight',
  'band',
  'cardioMachine',
  'other',
];

/** How an exercise is logged: load and reps, or only time (treadmill, bike…). */
export type ExerciseTracking = 'weightReps' | 'duration';

export type ExerciseName =
  { kind: 'catalog'; translationKey: string } | { kind: 'custom'; value: string };

export type Exercise = {
  id: Id;
  name: ExerciseName;
  primaryMuscleGroup: MuscleGroup;
  tracking: ExerciseTracking;
  /** Null for exercises you created before equipment existed. */
  equipment: Equipment | null;
  /** Archived instead of deleted, so past workouts keep their reference. */
  archivedAt: IsoDateTime | null;
};
