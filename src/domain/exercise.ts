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
  | 'core';

export type ExerciseName =
  { kind: 'catalog'; translationKey: string } | { kind: 'custom'; value: string };

export type Exercise = {
  id: Id;
  name: ExerciseName;
  primaryMuscleGroup: MuscleGroup;
  /** Archived instead of deleted, so past workouts keep their reference. */
  archivedAt: IsoDateTime | null;
};
