import type { SQLiteDatabase } from 'expo-sqlite';

import type { Id, IsoDateTime } from '@/domain/ids';
import type { CompletedWorkout } from '@/domain/training-summary';
import type { SetKind } from '@/domain/workout-session';

type CompletedSessionRow = {
  id: string;
  routine_id: string;
  started_at: string;
  finished_at: string;
};

type CompletedSetRow = {
  session_id: string;
  kind: SetKind;
  weight_kg: number;
  reps: number;
};

/** Completed workouts started at or after `fromIso`, with their completed sets. */
export async function listCompletedWorkoutsSince(
  db: SQLiteDatabase,
  fromIso: IsoDateTime,
): Promise<CompletedWorkout[]> {
  const sessionRows = await db.getAllAsync<CompletedSessionRow>(
    `SELECT id, routine_id, started_at, finished_at FROM workout_sessions
     WHERE status = 'completed' AND started_at >= ?
     ORDER BY started_at`,
    fromIso,
  );
  const setRows = await db.getAllAsync<CompletedSetRow>(
    `SELECT session_exercises.session_id, workout_sets.kind, workout_sets.weight_kg,
       workout_sets.reps
     FROM workout_sets
     JOIN session_exercises ON session_exercises.id = workout_sets.session_exercise_id
     JOIN workout_sessions ON workout_sessions.id = session_exercises.session_id
     WHERE workout_sessions.status = 'completed' AND workout_sessions.started_at >= ?
       AND workout_sets.status = 'completed' AND workout_sets.duration_seconds IS NULL`,
    fromIso,
  );
  return sessionRows.map((row) => ({
    id: row.id,
    routineId: row.routine_id,
    startedAt: row.started_at,
    finishedAt: row.finished_at,
    completedSets: setRows
      .filter((setRow) => setRow.session_id === row.id)
      .map((setRow) => ({ kind: setRow.kind, weightKg: setRow.weight_kg, reps: setRow.reps })),
  }));
}

/** Start times of completed workouts since `fromIso`, used for the weekly streak. */
export async function listCompletedWorkoutStarts(
  db: SQLiteDatabase,
  fromIso: IsoDateTime,
): Promise<IsoDateTime[]> {
  const rows = await db.getAllAsync<{ started_at: string }>(
    `SELECT started_at FROM workout_sessions
     WHERE status = 'completed' AND started_at >= ?`,
    fromIso,
  );
  return rows.map((row) => row.started_at);
}

/** Routine of the most recently finished workout, or null if there is none. */
export async function getLastCompletedRoutineId(db: SQLiteDatabase): Promise<Id | null> {
  const row = await db.getFirstAsync<{ routine_id: string }>(
    `SELECT routine_id FROM workout_sessions
     WHERE status = 'completed'
     ORDER BY finished_at DESC LIMIT 1`,
  );
  return row?.routine_id ?? null;
}
