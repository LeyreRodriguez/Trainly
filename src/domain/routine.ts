import type { Id, IsoDateTime } from './ids';

export type RoutineExercise = {
  id: Id;
  exerciseId: Id;
  position: number;
  warmupSets: number;
  workingSets: number;
  targetRepsMin: number;
  targetRepsMax: number;
  /** Planned rest between sets, in seconds. */
  targetRestSeconds: number;
  /** Free-text details (superset, tempo, technique…). Null when there are none. */
  notes: string | null;
};

export type Routine = {
  id: Id;
  name: string;
  exercises: RoutineExercise[];
  createdAt: IsoDateTime;
  updatedAt: IsoDateTime;
  archivedAt: IsoDateTime | null;
};
