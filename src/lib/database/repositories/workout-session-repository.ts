import type { SQLiteDatabase } from 'expo-sqlite';

import type { ExerciseName, ExerciseTracking } from '@/domain/exercise';
import { isRpe } from '@/domain/rpe';
import type {
  SessionExercise,
  SetKind,
  WorkoutSession,
  WorkoutSet,
} from '@/domain/workout-session';
import { isDurationSet, isWeightSet } from '@/domain/workout-session';

import { exerciseNameValue, toExerciseName } from './exercise-repository';

type SessionRow = {
  id: string;
  routine_id: string;
  routine_name: string;
  status: WorkoutSession['status'];
  started_at: string;
  finished_at: string | null;
  discarded_at: string | null;
};

type SessionExerciseRow = {
  id: string;
  session_id: string;
  exercise_id: string;
  exercise_name_kind: ExerciseName['kind'];
  exercise_name_value: string;
  position: number;
  target_reps_min: number;
  target_reps_max: number;
  target_rest_seconds: number;
  tracking: ExerciseTracking;
  target_duration_seconds: number | null;
  notes: string | null;
};

export type WorkoutSetRow = {
  id: string;
  session_exercise_id: string;
  position: number;
  kind: SetKind;
  status: WorkoutSet['status'];
  weight_kg: number | null;
  reps: number | null;
  rpe: number | null;
  completed_at: string | null;
  rest_seconds: number | null;
  duration_seconds: number | null;
};

export function toWorkoutSet(row: WorkoutSetRow): WorkoutSet {
  const base = { id: row.id, position: row.position, kind: row.kind };
  if (row.status === 'pending') {
    return { ...base, status: 'pending' };
  }
  const { weight_kg: weightKg, reps, rpe, completed_at: completedAt } = row;
  if (completedAt !== null && row.duration_seconds !== null) {
    return {
      ...base,
      status: 'completed',
      durationSeconds: row.duration_seconds,
      completedAt,
      restSeconds: row.rest_seconds,
    };
  }
  if (weightKg === null || reps === null || completedAt === null) {
    throw new Error(`Completed set ${row.id} is missing required values`);
  }
  if (rpe !== null && !isRpe(rpe)) {
    throw new Error(`Completed set ${row.id} has an invalid RPE`);
  }
  return {
    ...base,
    status: 'completed',
    weightKg,
    reps,
    rpe,
    completedAt,
    restSeconds: row.rest_seconds,
  };
}

function toSession(row: SessionRow, exercises: SessionExercise[]): WorkoutSession {
  const base = {
    id: row.id,
    routineId: row.routine_id,
    routineName: row.routine_name,
    startedAt: row.started_at,
    exercises,
  };
  switch (row.status) {
    case 'inProgress':
      return { ...base, status: 'inProgress' };
    case 'completed':
      if (row.finished_at === null) {
        throw new Error(`Completed session ${row.id} has no finish time`);
      }
      return { ...base, status: 'completed', finishedAt: row.finished_at };
    case 'discarded':
      if (row.discarded_at === null) {
        throw new Error(`Discarded session ${row.id} has no discard time`);
      }
      return { ...base, status: 'discarded', discardedAt: row.discarded_at };
  }
}

/** Map.groupBy is not available on every JS engine React Native runs on yet. */
function groupBy<T>(items: readonly T[], keyOf: (item: T) => string): Map<string, T[]> {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const key = keyOf(item);
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }
  return groups;
}

function toSessionExercises(
  exerciseRows: readonly SessionExerciseRow[],
  setRows: readonly WorkoutSetRow[],
): SessionExercise[] {
  return exerciseRows.map((exerciseRow): SessionExercise => ({
    id: exerciseRow.id,
    exerciseId: exerciseRow.exercise_id,
    exerciseName: toExerciseName(exerciseRow.exercise_name_kind, exerciseRow.exercise_name_value),
    position: exerciseRow.position,
    targetRepsMin: exerciseRow.target_reps_min,
    targetRepsMax: exerciseRow.target_reps_max,
    targetRestSeconds: exerciseRow.target_rest_seconds,
    tracking: exerciseRow.tracking,
    targetDurationSeconds: exerciseRow.target_duration_seconds,
    notes: exerciseRow.notes,
    sets: setRows
      .filter((setRow) => setRow.session_exercise_id === exerciseRow.id)
      .map(toWorkoutSet),
  }));
}

/** Loads the exercises and sets of one session. */
async function loadSession(db: SQLiteDatabase, sessionRow: SessionRow): Promise<WorkoutSession> {
  const exerciseRows = await db.getAllAsync<SessionExerciseRow>(
    'SELECT * FROM session_exercises WHERE session_id = ? ORDER BY position',
    sessionRow.id,
  );
  const setRows = await db.getAllAsync<WorkoutSetRow>(
    `SELECT workout_sets.* FROM workout_sets
     JOIN session_exercises ON session_exercises.id = workout_sets.session_exercise_id
     WHERE session_exercises.session_id = ?
     ORDER BY workout_sets.position`,
    sessionRow.id,
  );
  return toSession(sessionRow, toSessionExercises(exerciseRows, setRows));
}

export async function getInProgressSession(db: SQLiteDatabase): Promise<WorkoutSession | null> {
  const sessionRow = await db.getFirstAsync<SessionRow>(
    `SELECT * FROM workout_sessions WHERE status = 'inProgress'
     ORDER BY started_at DESC LIMIT 1`,
  );
  return sessionRow ? loadSession(db, sessionRow) : null;
}

export async function getSessionById(
  db: SQLiteDatabase,
  sessionId: string,
): Promise<WorkoutSession | null> {
  const sessionRow = await db.getFirstAsync<SessionRow>(
    'SELECT * FROM workout_sessions WHERE id = ?',
    sessionId,
  );
  return sessionRow ? loadSession(db, sessionRow) : null;
}

/**
 * Every completed session with its exercises and sets, newest first.
 * Three queries in total, whatever the number of sessions.
 */
export async function listCompletedSessions(db: SQLiteDatabase): Promise<WorkoutSession[]> {
  const sessionRows = await db.getAllAsync<SessionRow>(
    `SELECT * FROM workout_sessions WHERE status = 'completed' ORDER BY started_at DESC`,
  );
  const exerciseRows = await db.getAllAsync<SessionExerciseRow>(
    `SELECT session_exercises.* FROM session_exercises
     JOIN workout_sessions ON workout_sessions.id = session_exercises.session_id
     WHERE workout_sessions.status = 'completed'
     ORDER BY session_exercises.position`,
  );
  const setRows = await db.getAllAsync<WorkoutSetRow>(
    `SELECT workout_sets.* FROM workout_sets
     JOIN session_exercises ON session_exercises.id = workout_sets.session_exercise_id
     JOIN workout_sessions ON workout_sessions.id = session_exercises.session_id
     WHERE workout_sessions.status = 'completed'
     ORDER BY workout_sets.position`,
  );

  const exercisesBySession = groupBy(exerciseRows, (row) => row.session_id);
  const setsByExercise = groupBy(setRows, (row) => row.session_exercise_id);
  return sessionRows.map((sessionRow) => {
    const rows = exercisesBySession.get(sessionRow.id) ?? [];
    const sets = rows.flatMap((row) => setsByExercise.get(row.id) ?? []);
    return toSession(sessionRow, toSessionExercises(rows, sets));
  });
}

/** Saves one set. Called every time a set is completed or edited. */
export async function saveSet(
  db: SQLiteDatabase,
  sessionExerciseId: string,
  set: WorkoutSet,
): Promise<void> {
  const completed = set.status === 'completed' ? set : null;
  const weightSet = isWeightSet(set) ? set : null;
  await db.runAsync(
    `INSERT INTO workout_sets (id, session_exercise_id, position, kind, status,
       weight_kg, reps, rpe, completed_at, rest_seconds, duration_seconds)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (id) DO UPDATE SET
       position = excluded.position,
       kind = excluded.kind,
       status = excluded.status,
       weight_kg = excluded.weight_kg,
       reps = excluded.reps,
       rpe = excluded.rpe,
       completed_at = excluded.completed_at,
       rest_seconds = excluded.rest_seconds,
       duration_seconds = excluded.duration_seconds`,
    set.id,
    sessionExerciseId,
    set.position,
    set.kind,
    set.status,
    weightSet?.weightKg ?? null,
    weightSet?.reps ?? null,
    weightSet?.rpe ?? null,
    completed?.completedAt ?? null,
    completed?.restSeconds ?? null,
    isDurationSet(set) ? set.durationSeconds : null,
  );
}

/** "?, ?, ?" with one placeholder per value, for an IN (…) list. */
function placeholders(values: readonly unknown[]): string {
  return values.map(() => '?').join(', ');
}

/**
 * Saves the whole session in one transaction: its state, its exercises and their sets.
 * Called when it starts, after every change to today's workout, and when it ends.
 * Exercises and pending sets no longer in the session are deleted; logged sets never are.
 */
export async function saveSession(db: SQLiteDatabase, session: WorkoutSession): Promise<void> {
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO workout_sessions (id, routine_id, routine_name, status, started_at,
         finished_at, discarded_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (id) DO UPDATE SET
         status = excluded.status,
         finished_at = excluded.finished_at,
         discarded_at = excluded.discarded_at`,
      session.id,
      session.routineId,
      session.routineName,
      session.status,
      session.startedAt,
      session.status === 'completed' ? session.finishedAt : null,
      session.status === 'discarded' ? session.discardedAt : null,
    );

    const exerciseIds = session.exercises.map((exercise) => exercise.id);
    await db.runAsync(
      `DELETE FROM session_exercises
       WHERE session_id = ?
         AND id NOT IN (${placeholders(exerciseIds)})
         AND id NOT IN (SELECT session_exercise_id FROM workout_sets WHERE status = 'completed')`,
      session.id,
      ...exerciseIds,
    );

    for (const exercise of session.exercises) {
      await db.runAsync(
        `INSERT INTO session_exercises (id, session_id, exercise_id, exercise_name_kind,
           exercise_name_value, position, target_reps_min, target_reps_max, target_rest_seconds,
           tracking, target_duration_seconds, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT (id) DO UPDATE SET position = excluded.position`,
        exercise.id,
        session.id,
        exercise.exerciseId,
        exercise.exerciseName.kind,
        exerciseNameValue(exercise.exerciseName),
        exercise.position,
        exercise.targetRepsMin,
        exercise.targetRepsMax,
        exercise.targetRestSeconds,
        exercise.tracking,
        exercise.targetDurationSeconds,
        exercise.notes,
      );

      const setIds = exercise.sets.map((set) => set.id);
      await db.runAsync(
        `DELETE FROM workout_sets
         WHERE session_exercise_id = ? AND status = 'pending' AND id NOT IN (${placeholders(setIds)})`,
        exercise.id,
        ...setIds,
      );
      for (const set of exercise.sets) {
        await saveSet(db, exercise.id, set);
      }
    }
  });
}
