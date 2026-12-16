import type { SQLiteDatabase } from 'expo-sqlite';

import type { CalendarSession } from '@/domain/calendar';
import type { Id, IsoDateTime } from '@/domain/ids';
import type { LocalDate } from '@/domain/local-date';
import type { PlannedWorkout } from '@/domain/planned-workout';
import {
  expandRecurringWorkouts,
  mergePlannedWorkouts,
  type RecurringWorkout,
  type RecurringWorkoutSkip,
  type Weekday,
} from '@/domain/recurring-workout';

type PlannedWorkoutRow = {
  id: string;
  routine_id: string;
  scheduled_date: string;
  created_at: string;
};

type RecurringWorkoutRow = {
  id: string;
  routine_id: string;
  weekday: number;
  starts_on: string;
  ends_on: string | null;
  created_at: string;
};

type RecurringWorkoutSkipRow = { id: string; recurring_workout_id: string; skipped_date: string };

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

export function toRecurringWorkout(row: RecurringWorkoutRow): RecurringWorkout {
  return {
    id: row.id,
    routineId: row.routine_id,
    weekday: row.weekday as Weekday,
    startsOn: row.starts_on,
    endsOn: row.ends_on,
    createdAt: row.created_at,
  };
}

/** Weekly series that have at least one day between two local days. Skips archived routines. */
export async function listRecurringWorkouts(
  db: SQLiteDatabase,
  fromDate: LocalDate,
  toDate: LocalDate,
): Promise<RecurringWorkout[]> {
  const rows = await db.getAllAsync<RecurringWorkoutRow>(
    `SELECT recurring_workouts.* FROM recurring_workouts
     JOIN routines ON routines.id = recurring_workouts.routine_id
     WHERE routines.archived_at IS NULL
       AND recurring_workouts.starts_on <= ?
       AND (recurring_workouts.ends_on IS NULL OR recurring_workouts.ends_on >= ?)
     ORDER BY recurring_workouts.created_at`,
    toDate,
    fromDate,
  );
  return rows.map(toRecurringWorkout);
}

export async function getRecurringWorkout(
  db: SQLiteDatabase,
  id: Id,
): Promise<RecurringWorkout | null> {
  const row = await db.getFirstAsync<RecurringWorkoutRow>(
    'SELECT * FROM recurring_workouts WHERE id = ?',
    id,
  );
  return row ? toRecurringWorkout(row) : null;
}

async function listRecurringWorkoutSkips(
  db: SQLiteDatabase,
  fromDate: LocalDate,
  toDate: LocalDate,
): Promise<RecurringWorkoutSkip[]> {
  const rows = await db.getAllAsync<RecurringWorkoutSkipRow>(
    'SELECT * FROM recurring_workout_skips WHERE skipped_date BETWEEN ? AND ?',
    fromDate,
    toDate,
  );
  return rows.map((row) => ({
    id: row.id,
    recurringWorkoutId: row.recurring_workout_id,
    skippedDate: row.skipped_date,
  }));
}

/** Everything planned between two local days: one-off plans and the days of weekly series. */
export async function listScheduledWorkouts(
  db: SQLiteDatabase,
  fromDate: LocalDate,
  toDate: LocalDate,
): Promise<PlannedWorkout[]> {
  const [oneOff, recurring, skips] = await Promise.all([
    listPlannedWorkouts(db, fromDate, toDate),
    listRecurringWorkouts(db, fromDate, toDate),
    listRecurringWorkoutSkips(db, fromDate, toDate),
  ]);
  return mergePlannedWorkouts(oneOff, expandRecurringWorkouts(recurring, skips, fromDate, toDate));
}

/** Saves a new series (one row per weekday) all at once. */
export async function saveRecurringWorkouts(
  db: SQLiteDatabase,
  recurringWorkouts: readonly RecurringWorkout[],
): Promise<void> {
  await db.withTransactionAsync(async () => {
    for (const recurring of recurringWorkouts) {
      await db.runAsync(
        `INSERT INTO recurring_workouts (id, routine_id, weekday, starts_on, ends_on, created_at)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT (id) DO UPDATE SET ends_on = excluded.ends_on`,
        recurring.id,
        recurring.routineId,
        recurring.weekday,
        recurring.startsOn,
        recurring.endsOn,
        recurring.createdAt,
      );
    }
  });
}

export async function deleteRecurringWorkout(db: SQLiteDatabase, id: Id): Promise<void> {
  await db.runAsync('DELETE FROM recurring_workouts WHERE id = ?', id);
}

export async function saveRecurringWorkoutSkip(
  db: SQLiteDatabase,
  skip: RecurringWorkoutSkip,
): Promise<void> {
  await db.runAsync(
    `INSERT INTO recurring_workout_skips (id, recurring_workout_id, skipped_date)
     VALUES (?, ?, ?)
     ON CONFLICT (recurring_workout_id, skipped_date) DO NOTHING`,
    skip.id,
    skip.recurringWorkoutId,
    skip.skippedDate,
  );
}
