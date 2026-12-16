import type { SQLiteDatabase } from 'expo-sqlite';

import type {
  Equipment,
  Exercise,
  ExerciseName,
  ExerciseTracking,
  MuscleGroup,
} from '@/domain/exercise';

type ExerciseRow = {
  id: string;
  name_kind: ExerciseName['kind'];
  name_value: string;
  primary_muscle_group: MuscleGroup;
  tracking: ExerciseTracking;
  equipment: Equipment | null;
  archived_at: string | null;
};

export function toExerciseName(kind: ExerciseName['kind'], value: string): ExerciseName {
  return kind === 'catalog' ? { kind, translationKey: value } : { kind, value };
}

export function exerciseNameValue(name: ExerciseName): string {
  return name.kind === 'catalog' ? name.translationKey : name.value;
}

function toExercise(row: ExerciseRow): Exercise {
  return {
    id: row.id,
    name: toExerciseName(row.name_kind, row.name_value),
    primaryMuscleGroup: row.primary_muscle_group,
    tracking: row.tracking,
    equipment: row.equipment,
    archivedAt: row.archived_at,
  };
}

/** Every exercise, archived ones included (routines and history may still use them). */
export async function listAllExercises(db: SQLiteDatabase): Promise<Exercise[]> {
  const rows = await db.getAllAsync<ExerciseRow>('SELECT * FROM exercises');
  return rows.map(toExercise);
}

export async function listActiveExercises(db: SQLiteDatabase): Promise<Exercise[]> {
  const rows = await db.getAllAsync<ExerciseRow>(
    'SELECT * FROM exercises WHERE archived_at IS NULL',
  );
  return rows.map(toExercise);
}

export async function getExercisesByIds(
  db: SQLiteDatabase,
  ids: readonly string[],
): Promise<Map<string, Exercise>> {
  if (ids.length === 0) {
    return new Map();
  }
  const placeholders = ids.map(() => '?').join(', ');
  const rows = await db.getAllAsync<ExerciseRow>(
    `SELECT * FROM exercises WHERE id IN (${placeholders})`,
    ...ids,
  );
  return new Map(rows.map((row) => [row.id, toExercise(row)]));
}
