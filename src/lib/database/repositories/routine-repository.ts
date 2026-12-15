import type { SQLiteDatabase } from 'expo-sqlite';

import type { Routine, RoutineExercise } from '@/domain/routine';

type RoutineRow = {
  id: string;
  name: string;
  created_at: string;
  updated_at: string;
  archived_at: string | null;
};

type RoutineExerciseRow = {
  id: string;
  routine_id: string;
  exercise_id: string;
  position: number;
  warmup_sets: number;
  working_sets: number;
  target_reps_min: number;
  target_reps_max: number;
  target_rest_seconds: number;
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
    notes: row.notes,
  };
}

function toRoutine(row: RoutineRow, exerciseRows: RoutineExerciseRow[]): Routine {
  return {
    id: row.id,
    name: row.name,
    exercises: exerciseRows.map(toRoutineExercise),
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
           working_sets, target_reps_min, target_reps_max, target_rest_seconds, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        exercise.id,
        routine.id,
        exercise.exerciseId,
        exercise.position,
        exercise.warmupSets,
        exercise.workingSets,
        exercise.targetRepsMin,
        exercise.targetRepsMax,
        exercise.targetRestSeconds,
        exercise.notes,
      );
    }
  });
}
