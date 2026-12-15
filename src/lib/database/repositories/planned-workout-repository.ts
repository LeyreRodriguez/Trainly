import type { SQLiteDatabase } from 'expo-sqlite';

import type { CalendarSession } from '@/domain/calendar';
import type { Id, IsoDateTime } from '@/domain/ids';
import type { LocalDate } from '@/domain/local-date';
import type { PlannedWorkout } from '@/domain/planned-workout';

type PlannedWorkoutRow = {
  id: string;
  routine_id: string;
  scheduled_date: string;
  created_at: string;
};

type CalendarSessionRow = {
  id: string;
  routine_id: string;
  routine_name: string;
  started_at: string;
  finished_at: string;
  exercise_count: number;
};

/** Planned workouts between two local days, both included. Skips archived routines. */
export async function listPlannedWorkouts(
  db: SQLiteDatabase,
  fromDate: LocalDate,
  toDate: LocalDate,
): Promise<PlannedWorkout[]> {
  const rows = await db.getAllAsync<PlannedWorkoutRow>(
    `SELECT planned_workouts.* FROM planned_workouts
     JOIN routines ON routines.id = planned_workouts.routine_id
     WHERE routines.archived_at IS NULL
       AND planned_workouts.scheduled_date BETWEEN ? AND ?
     ORDER BY planned_workouts.scheduled_date, planned_workouts.created_at`,
    fromDate,
    toDate,
  );
  return rows.map((row) => ({
    id: row.id,
    routineId: row.routine_id,
    scheduledDate: row.scheduled_date,
    createdAt: row.created_at,
  }));
}

export async function savePlannedWorkout(
  db: SQLiteDatabase,
  plannedWorkout: PlannedWorkout,
): Promise<void> {
  await db.runAsync(
    `INSERT INTO planned_workouts (id, routine_id, scheduled_date, created_at)
     VALUES (?, ?, ?, ?)
     ON CONFLICT (id) DO UPDATE SET
       routine_id = excluded.routine_id,
       scheduled_date = excluded.scheduled_date`,
    plannedWorkout.id,
    plannedWorkout.routineId,
    plannedWorkout.scheduledDate,
    plannedWorkout.createdAt,
  );
}

export async function deletePlannedWorkout(db: SQLiteDatabase, id: Id): Promise<void> {
  await db.runAsync('DELETE FROM planned_workouts WHERE id = ?', id);
}

/** Completed sessions finished in [fromIso, toIso), oldest first. */
export async function listCompletedSessionsBetween(
  db: SQLiteDatabase,
  fromIso: IsoDateTime,
  toIso: IsoDateTime,
): Promise<CalendarSession[]> {
  const rows = await db.getAllAsync<CalendarSessionRow>(
    `SELECT workout_sessions.id, workout_sessions.routine_id, workout_sessions.routine_name,
       workout_sessions.started_at, workout_sessions.finished_at,
       COUNT(session_exercises.id) AS exercise_count
     FROM workout_sessions
     LEFT JOIN session_exercises ON session_exercises.session_id = workout_sessions.id
     WHERE workout_sessions.status = 'completed'
       AND workout_sessions.finished_at >= ? AND workout_sessions.finished_at < ?
     GROUP BY workout_sessions.id
     ORDER BY workout_sessions.finished_at`,
    fromIso,
    toIso,
  );
  return rows.map((row) => ({
    id: row.id,
    routineId: row.routine_id,
    routineName: row.routine_name,
    startedAt: row.started_at,
    finishedAt: row.finished_at,
    exerciseCount: row.exercise_count,
  }));
}
