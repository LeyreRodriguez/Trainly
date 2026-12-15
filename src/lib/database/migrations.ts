import type { SQLiteDatabase } from 'expo-sqlite';

const initialSchema = `
CREATE TABLE exercises (
  id TEXT PRIMARY KEY NOT NULL,
  name_kind TEXT NOT NULL CHECK (name_kind IN ('catalog', 'custom')),
  name_value TEXT NOT NULL,
  primary_muscle_group TEXT NOT NULL,
  archived_at TEXT
);

CREATE TABLE routines (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  archived_at TEXT
);

CREATE TABLE routine_exercises (
  id TEXT PRIMARY KEY NOT NULL,
  routine_id TEXT NOT NULL REFERENCES routines (id) ON DELETE CASCADE,
  exercise_id TEXT NOT NULL REFERENCES exercises (id),
  position INTEGER NOT NULL,
  warmup_sets INTEGER NOT NULL CHECK (warmup_sets >= 0),
  working_sets INTEGER NOT NULL CHECK (working_sets > 0),
  target_reps_min INTEGER NOT NULL CHECK (target_reps_min > 0),
  target_reps_max INTEGER NOT NULL CHECK (target_reps_max >= target_reps_min),
  target_rest_seconds INTEGER NOT NULL CHECK (target_rest_seconds >= 0)
);

CREATE TABLE workout_sessions (
  id TEXT PRIMARY KEY NOT NULL,
  routine_id TEXT NOT NULL REFERENCES routines (id),
  routine_name TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('inProgress', 'completed', 'discarded')),
  started_at TEXT NOT NULL,
  finished_at TEXT,
  discarded_at TEXT,
  CHECK ((status = 'completed') = (finished_at IS NOT NULL)),
  CHECK ((status = 'discarded') = (discarded_at IS NOT NULL))
);

CREATE TABLE session_exercises (
  id TEXT PRIMARY KEY NOT NULL,
  session_id TEXT NOT NULL REFERENCES workout_sessions (id) ON DELETE CASCADE,
  exercise_id TEXT NOT NULL REFERENCES exercises (id),
  exercise_name_kind TEXT NOT NULL CHECK (exercise_name_kind IN ('catalog', 'custom')),
  exercise_name_value TEXT NOT NULL,
  position INTEGER NOT NULL,
  target_reps_min INTEGER NOT NULL,
  target_reps_max INTEGER NOT NULL,
  target_rest_seconds INTEGER NOT NULL
);

CREATE TABLE workout_sets (
  id TEXT PRIMARY KEY NOT NULL,
  session_exercise_id TEXT NOT NULL REFERENCES session_exercises (id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('warmup', 'working')),
  status TEXT NOT NULL CHECK (status IN ('pending', 'completed')),
  weight_kg REAL,
  reps INTEGER,
  rpe REAL,
  completed_at TEXT,
  rest_seconds INTEGER,
  CHECK (status = 'pending' OR (weight_kg IS NOT NULL AND weight_kg >= 0 AND reps IS NOT NULL AND reps > 0 AND completed_at IS NOT NULL)),
  CHECK (rpe IS NULL OR rpe BETWEEN 6 AND 10)
);

CREATE INDEX idx_routine_exercises_routine ON routine_exercises (routine_id);
CREATE INDEX idx_session_exercises_session ON session_exercises (session_id);
CREATE INDEX idx_workout_sets_session_exercise ON workout_sets (session_exercise_id);
CREATE INDEX idx_workout_sessions_status ON workout_sessions (status, started_at);
`;

const exerciseCatalogSeed = `
INSERT INTO exercises (id, name_kind, name_value, primary_muscle_group) VALUES
  ('catalog-back-squat', 'catalog', 'exercises.backSquat', 'quads'),
  ('catalog-bench-press', 'catalog', 'exercises.benchPress', 'chest'),
  ('catalog-deadlift', 'catalog', 'exercises.deadlift', 'hamstrings'),
  ('catalog-overhead-press', 'catalog', 'exercises.overheadPress', 'shoulders'),
  ('catalog-barbell-row', 'catalog', 'exercises.barbellRow', 'back'),
  ('catalog-pull-up', 'catalog', 'exercises.pullUp', 'back'),
  ('catalog-romanian-deadlift', 'catalog', 'exercises.romanianDeadlift', 'hamstrings'),
  ('catalog-hip-thrust', 'catalog', 'exercises.hipThrust', 'glutes'),
  ('catalog-dumbbell-curl', 'catalog', 'exercises.dumbbellCurl', 'biceps'),
  ('catalog-triceps-pushdown', 'catalog', 'exercises.tricepsPushdown', 'triceps');
`;

const plannedWorkoutsSchema = `
CREATE TABLE planned_workouts (
  id TEXT PRIMARY KEY NOT NULL,
  routine_id TEXT NOT NULL REFERENCES routines (id) ON DELETE CASCADE,
  scheduled_date TEXT NOT NULL CHECK (
    length(scheduled_date) = 10 AND scheduled_date GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]'
  ),
  created_at TEXT NOT NULL
);

CREATE INDEX idx_planned_workouts_date ON planned_workouts (scheduled_date);
`;

const exerciseNotesSchema = `
ALTER TABLE routine_exercises ADD COLUMN notes TEXT CHECK (notes IS NULL OR length(notes) <= 500);
ALTER TABLE session_exercises ADD COLUMN notes TEXT;
`;

/** Ordered list of migrations. Never edit one that has shipped: add a new one instead. */
const migrations: readonly string[] = [
  initialSchema,
  exerciseCatalogSeed,
  plannedWorkoutsSchema,
  exerciseNotesSchema,
];

export async function migrateDatabase(db: SQLiteDatabase): Promise<void> {
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');

  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const currentVersion = row?.user_version ?? 0;

  for (let version = currentVersion; version < migrations.length; version++) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(migrations[version]);
      await db.execAsync(`PRAGMA user_version = ${version + 1}`);
    });
  }
}
