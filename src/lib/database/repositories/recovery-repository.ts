import type { SQLiteDatabase } from 'expo-sqlite';

import type { MuscleGroup } from '@/domain/exercise';
import type { IsoDateTime } from '@/domain/ids';
import type { FatigueSet } from '@/domain/recovery';
import { isRpe } from '@/domain/rpe';

type FatigueSetRow = {
  primary_muscle_group: MuscleGroup;
  completed_at: string;
  rpe: number | null;
};

export function toFatigueSet(row: FatigueSetRow): FatigueSet {
  return {
    muscleGroup: row.primary_muscle_group,
    completedAt: row.completed_at,
    rpe: row.rpe !== null && isRpe(row.rpe) ? row.rpe : null,
  };
}

/**
 * Completed working weight × reps sets of finished workouts since `fromIso`,
 * with the primary muscle group of their exercise. Warm-ups and cardio are left out.
 */
export async function listFatigueSetsSince(
  db: SQLiteDatabase,
  fromIso: IsoDateTime,
): Promise<FatigueSet[]> {
  const rows = await db.getAllAsync<FatigueSetRow>(
    `SELECT exercises.primary_muscle_group, workout_sets.completed_at, workout_sets.rpe
     FROM workout_sets
     JOIN session_exercises ON session_exercises.id = workout_sets.session_exercise_id
     JOIN workout_sessions ON workout_sessions.id = session_exercises.session_id
     JOIN exercises ON exercises.id = session_exercises.exercise_id
     WHERE workout_sessions.status = 'completed'
       AND workout_sets.status = 'completed'
       AND workout_sets.kind = 'working'
       AND workout_sets.duration_seconds IS NULL
       AND workout_sets.completed_at >= ?`,
    fromIso,
  );
  return rows.map(toFatigueSet);
}
