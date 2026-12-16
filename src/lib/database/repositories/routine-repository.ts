import type { SQLiteDatabase } from 'expo-sqlite';

import type { Id, IsoDateTime } from '@/domain/ids';
import type { Routine, RoutineExercise } from '@/domain/routine';

export type RoutineRow = {
  id: string;
  name: string;
  created_at: string;
  updated_at: string;
  archived_at: string | null;
};

export type RoutineExerciseRow = {
  id: string;
  routine_id: string;
  exercise_id: string;
  position: number;
  warmup_sets: number;
  working_sets: number;
  target_reps_min: number;
  target_reps_max: number;
  target_rest_seconds: number;
  target_duration_seconds: number | null;
  notes: string | null;
};

function toRoutineExercise(row: RoutineExerciseRow): RoutineExercise {
  return {
    id: row.id,
    exerciseId: row.exercise_id,
    position: row.position,
    warmupSets: row.warmup_sets,
    workingSets: row.working_sets,
    targetRepsMin: row.target_reps_min,
    targetRepsMax: row.target_reps_max,
    targetRestSeconds: row.target_rest_seconds,
    targetDurationSeconds: row.target_duration_seconds,
    notes: row.notes,
  };
}

/** Builds a routine from its row and its exercise rows, ordered by position. */
export function toRoutine(row: RoutineRow, exerciseRows: RoutineExerciseRow[]): Routine {
  return {
    id: row.id,
    name: row.name,
    exercises: [...exerciseRows]
      .sort((first, second) => first.position - second.position)
      .map(toRoutineExercise),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    archivedAt: row.archived_at,
  };
}

export async function listActiveRoutines(db: SQLiteDatabase): Promise<Routine[]> {
  const routineRows = await db.getAllAsync<RoutineRow>(
    'SELECT * FROM routines WHERE archived_at IS NULL ORDER BY name',
  );
  const exerciseRows = await db.getAllAsync<RoutineExerciseRow>(
    `SELECT routine_exercises.* FROM routine_exercises
     JOIN routines ON routines.id = routine_exercises.routine_id
     WHERE routines.archived_at IS NULL
     ORDER BY routine_exercises.position`,
  );
  return routineRows.map((row) =>
    toRoutine(
      row,
      exerciseRows.filter((exerciseRow) => exerciseRow.routine_id === row.id),
    ),
  );
}

/** The routine with that id, archived or not. Null when it doesn't exist. */
export async function getRoutineById(db: SQLiteDatabase, id: Id): Promise<Routine | null> {
  const routineRow = await db.getFirstAsync<RoutineRow>('SELECT * FROM routines WHERE id = ?', id);
  if (!routineRow) {
    return null;
  }
  const exerciseRows = await db.getAllAsync<RoutineExerciseRow>(
    'SELECT * FROM routine_exercises WHERE routine_id = ? ORDER BY position',
    id,
  );
  return toRoutine(routineRow, exerciseRows);
}

/**
 * Creates or updates a routine with all its exercises, in one transaction.
 * Its exercises are replaced as a whole: nothing references routine_exercises, and past
 * workouts keep their own copy of every exercise, so the history is never affected.
 */
export async function saveRoutine(db: SQLiteDatabase, routine: Routine): Promise<void> {
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO routines (id, name, created_at, updated_at, archived_at)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT (id) DO UPDATE SET
         name = excluded.name,
         updated_at = excluded.updated_at,
         archived_at = excluded.archived_at`,
      routine.id,
      routine.name,
      routine.createdAt,
      routine.updatedAt,
      routine.archivedAt,
    );
    await db.runAsync('DELETE FROM routine_exercises WHERE routine_id = ?', routine.id);
    for (const exercise of routine.exercises) {
      await db.runAsync(
        `INSERT INTO routine_exercises (id, routine_id, exercise_id, position, warmup_sets,
           working_sets, target_reps_min, target_reps_max, target_rest_seconds,
           target_duration_seconds, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        exercise.id,
        routine.id,
        exercise.exerciseId,
        exercise.position,
        exercise.warmupSets,
        exercise.workingSets,
        exercise.targetRepsMin,
        exercise.targetRepsMax,
        exercise.targetRestSeconds,
        exercise.targetDurationSeconds,
        exercise.notes,
      );
    }
  });
}

/**
 * "Deletes" a routine without losing anything: it disappears from lists and plans,
 * but the workouts already done with it stay in the history.
 */
export async function archiveRoutine(db: SQLiteDatabase, id: Id, now: IsoDateTime): Promise<void> {
  await db.runAsync(
    'UPDATE routines SET archived_at = ?, updated_at = ? WHERE id = ? AND archived_at IS NULL',
    now,
    now,
    id,
  );
}
