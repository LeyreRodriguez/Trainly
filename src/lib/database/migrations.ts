import type { SQLiteDatabase } from 'expo-sqlite';

import { catalogEquipment } from '@/domain/catalog-equipment';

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

/**
 * A full strength-training catalog: barbell, dumbbell, machine, cable, kettlebell and bodyweight
 * exercises for every muscle group. ON CONFLICT keeps rows that already exist untouched.
 */
const exerciseCatalogExpansion = `
INSERT INTO exercises (id, name_kind, name_value, primary_muscle_group) VALUES
  ('catalog-incline-bench-press', 'catalog', 'exercises.inclineBenchPress', 'chest'),
  ('catalog-decline-bench-press', 'catalog', 'exercises.declineBenchPress', 'chest'),
  ('catalog-dumbbell-bench-press', 'catalog', 'exercises.dumbbellBenchPress', 'chest'),
  ('catalog-incline-dumbbell-press', 'catalog', 'exercises.inclineDumbbellPress', 'chest'),
  ('catalog-decline-dumbbell-press', 'catalog', 'exercises.declineDumbbellPress', 'chest'),
  ('catalog-smith-bench-press', 'catalog', 'exercises.smithBenchPress', 'chest'),
  ('catalog-machine-chest-press', 'catalog', 'exercises.machineChestPress', 'chest'),
  ('catalog-dumbbell-fly', 'catalog', 'exercises.dumbbellFly', 'chest'),
  ('catalog-incline-dumbbell-fly', 'catalog', 'exercises.inclineDumbbellFly', 'chest'),
  ('catalog-cable-crossover', 'catalog', 'exercises.cableCrossover', 'chest'),
  ('catalog-low-to-high-cable-fly', 'catalog', 'exercises.lowToHighCableFly', 'chest'),
  ('catalog-pec-deck', 'catalog', 'exercises.pecDeck', 'chest'),
  ('catalog-push-up', 'catalog', 'exercises.pushUp', 'chest'),
  ('catalog-incline-push-up', 'catalog', 'exercises.inclinePushUp', 'chest'),
  ('catalog-decline-push-up', 'catalog', 'exercises.declinePushUp', 'chest'),
  ('catalog-chest-dip', 'catalog', 'exercises.chestDip', 'chest'),
  ('catalog-dumbbell-pullover', 'catalog', 'exercises.dumbbellPullover', 'chest'),
  ('catalog-chin-up', 'catalog', 'exercises.chinUp', 'back'),
  ('catalog-neutral-grip-pull-up', 'catalog', 'exercises.neutralGripPullUp', 'back'),
  ('catalog-assisted-pull-up', 'catalog', 'exercises.assistedPullUp', 'back'),
  ('catalog-lat-pulldown', 'catalog', 'exercises.latPulldown', 'back'),
  ('catalog-close-grip-lat-pulldown', 'catalog', 'exercises.closeGripLatPulldown', 'back'),
  ('catalog-straight-arm-pulldown', 'catalog', 'exercises.straightArmPulldown', 'back'),
  ('catalog-seated-cable-row', 'catalog', 'exercises.seatedCableRow', 'back'),
  ('catalog-dumbbell-row', 'catalog', 'exercises.dumbbellRow', 'back'),
  ('catalog-pendlay-row', 'catalog', 'exercises.pendlayRow', 'back'),
  ('catalog-t-bar-row', 'catalog', 'exercises.tBarRow', 'back'),
  ('catalog-chest-supported-row', 'catalog', 'exercises.chestSupportedRow', 'back'),
  ('catalog-machine-row', 'catalog', 'exercises.machineRow', 'back'),
  ('catalog-inverted-row', 'catalog', 'exercises.invertedRow', 'back'),
  ('catalog-seal-row', 'catalog', 'exercises.sealRow', 'back'),
  ('catalog-meadows-row', 'catalog', 'exercises.meadowsRow', 'back'),
  ('catalog-rack-pull', 'catalog', 'exercises.rackPull', 'back'),
  ('catalog-barbell-shrug', 'catalog', 'exercises.barbellShrug', 'back'),
  ('catalog-dumbbell-shrug', 'catalog', 'exercises.dumbbellShrug', 'back'),
  ('catalog-back-extension', 'catalog', 'exercises.backExtension', 'back'),
  ('catalog-dumbbell-shoulder-press', 'catalog', 'exercises.dumbbellShoulderPress', 'shoulders'),
  ('catalog-arnold-press', 'catalog', 'exercises.arnoldPress', 'shoulders'),
  ('catalog-machine-shoulder-press', 'catalog', 'exercises.machineShoulderPress', 'shoulders'),
  ('catalog-smith-shoulder-press', 'catalog', 'exercises.smithShoulderPress', 'shoulders'),
  ('catalog-push-press', 'catalog', 'exercises.pushPress', 'shoulders'),
  ('catalog-landmine-press', 'catalog', 'exercises.landminePress', 'shoulders'),
  ('catalog-lateral-raise', 'catalog', 'exercises.lateralRaise', 'shoulders'),
  ('catalog-cable-lateral-raise', 'catalog', 'exercises.cableLateralRaise', 'shoulders'),
  ('catalog-machine-lateral-raise', 'catalog', 'exercises.machineLateralRaise', 'shoulders'),
  ('catalog-front-raise', 'catalog', 'exercises.frontRaise', 'shoulders'),
  ('catalog-rear-delt-fly', 'catalog', 'exercises.rearDeltFly', 'shoulders'),
  ('catalog-reverse-pec-deck', 'catalog', 'exercises.reversePecDeck', 'shoulders'),
  ('catalog-reverse-cable-fly', 'catalog', 'exercises.reverseCableFly', 'shoulders'),
  ('catalog-face-pull', 'catalog', 'exercises.facePull', 'shoulders'),
  ('catalog-upright-row', 'catalog', 'exercises.uprightRow', 'shoulders'),
  ('catalog-pike-push-up', 'catalog', 'exercises.pikePushUp', 'shoulders'),
  ('catalog-handstand-push-up', 'catalog', 'exercises.handstandPushUp', 'shoulders'),
  ('catalog-barbell-curl', 'catalog', 'exercises.barbellCurl', 'biceps'),
  ('catalog-ez-bar-curl', 'catalog', 'exercises.ezBarCurl', 'biceps'),
  ('catalog-hammer-curl', 'catalog', 'exercises.hammerCurl', 'biceps'),
  ('catalog-incline-dumbbell-curl', 'catalog', 'exercises.inclineDumbbellCurl', 'biceps'),
  ('catalog-concentration-curl', 'catalog', 'exercises.concentrationCurl', 'biceps'),
  ('catalog-preacher-curl', 'catalog', 'exercises.preacherCurl', 'biceps'),
  ('catalog-cable-curl', 'catalog', 'exercises.cableCurl', 'biceps'),
  ('catalog-bayesian-curl', 'catalog', 'exercises.bayesianCurl', 'biceps'),
  ('catalog-rope-hammer-curl', 'catalog', 'exercises.ropeHammerCurl', 'biceps'),
  ('catalog-spider-curl', 'catalog', 'exercises.spiderCurl', 'biceps'),
  ('catalog-machine-curl', 'catalog', 'exercises.machineCurl', 'biceps'),
  ('catalog-reverse-curl', 'catalog', 'exercises.reverseCurl', 'biceps'),
  ('catalog-zottman-curl', 'catalog', 'exercises.zottmanCurl', 'biceps'),
  ('catalog-close-grip-bench-press', 'catalog', 'exercises.closeGripBenchPress', 'triceps'),
  ('catalog-skull-crusher', 'catalog', 'exercises.skullCrusher', 'triceps'),
  ('catalog-overhead-triceps-extension', 'catalog', 'exercises.overheadTricepsExtension', 'triceps'),
  ('catalog-cable-overhead-triceps-extension', 'catalog', 'exercises.cableOverheadTricepsExtension', 'triceps'),
  ('catalog-rope-pushdown', 'catalog', 'exercises.ropePushdown', 'triceps'),
  ('catalog-single-arm-pushdown', 'catalog', 'exercises.singleArmPushdown', 'triceps'),
  ('catalog-triceps-kickback', 'catalog', 'exercises.tricepsKickback', 'triceps'),
  ('catalog-machine-triceps-extension', 'catalog', 'exercises.machineTricepsExtension', 'triceps'),
  ('catalog-jm-press', 'catalog', 'exercises.jmPress', 'triceps'),
  ('catalog-triceps-dip', 'catalog', 'exercises.tricepsDip', 'triceps'),
  ('catalog-bench-dip', 'catalog', 'exercises.benchDip', 'triceps'),
  ('catalog-diamond-push-up', 'catalog', 'exercises.diamondPushUp', 'triceps'),
  ('catalog-front-squat', 'catalog', 'exercises.frontSquat', 'quads'),
  ('catalog-goblet-squat', 'catalog', 'exercises.gobletSquat', 'quads'),
  ('catalog-box-squat', 'catalog', 'exercises.boxSquat', 'quads'),
  ('catalog-smith-squat', 'catalog', 'exercises.smithSquat', 'quads'),
  ('catalog-hack-squat', 'catalog', 'exercises.hackSquat', 'quads'),
  ('catalog-pendulum-squat', 'catalog', 'exercises.pendulumSquat', 'quads'),
  ('catalog-belt-squat', 'catalog', 'exercises.beltSquat', 'quads'),
  ('catalog-leg-press', 'catalog', 'exercises.legPress', 'quads'),
  ('catalog-leg-extension', 'catalog', 'exercises.legExtension', 'quads'),
  ('catalog-bulgarian-split-squat', 'catalog', 'exercises.bulgarianSplitSquat', 'quads'),
  ('catalog-lunge', 'catalog', 'exercises.lunge', 'quads'),
  ('catalog-walking-lunge', 'catalog', 'exercises.walkingLunge', 'quads'),
  ('catalog-reverse-lunge', 'catalog', 'exercises.reverseLunge', 'quads'),
  ('catalog-step-up', 'catalog', 'exercises.stepUp', 'quads'),
  ('catalog-trap-bar-deadlift', 'catalog', 'exercises.trapBarDeadlift', 'quads'),
  ('catalog-sissy-squat', 'catalog', 'exercises.sissySquat', 'quads'),
  ('catalog-pistol-squat', 'catalog', 'exercises.pistolSquat', 'quads'),
  ('catalog-bodyweight-squat', 'catalog', 'exercises.bodyweightSquat', 'quads'),
  ('catalog-wall-sit', 'catalog', 'exercises.wallSit', 'quads'),
  ('catalog-stiff-leg-deadlift', 'catalog', 'exercises.stiffLegDeadlift', 'hamstrings'),
  ('catalog-dumbbell-romanian-deadlift', 'catalog', 'exercises.dumbbellRomanianDeadlift', 'hamstrings'),
  ('catalog-single-leg-romanian-deadlift', 'catalog', 'exercises.singleLegRomanianDeadlift', 'hamstrings'),
  ('catalog-good-morning', 'catalog', 'exercises.goodMorning', 'hamstrings'),
  ('catalog-lying-leg-curl', 'catalog', 'exercises.lyingLegCurl', 'hamstrings'),
  ('catalog-seated-leg-curl', 'catalog', 'exercises.seatedLegCurl', 'hamstrings'),
  ('catalog-standing-leg-curl', 'catalog', 'exercises.standingLegCurl', 'hamstrings'),
  ('catalog-nordic-curl', 'catalog', 'exercises.nordicCurl', 'hamstrings'),
  ('catalog-glute-ham-raise', 'catalog', 'exercises.gluteHamRaise', 'hamstrings'),
  ('catalog-stability-ball-leg-curl', 'catalog', 'exercises.stabilityBallLegCurl', 'hamstrings'),
  ('catalog-kettlebell-swing', 'catalog', 'exercises.kettlebellSwing', 'hamstrings'),
  ('catalog-sumo-deadlift', 'catalog', 'exercises.sumoDeadlift', 'glutes'),
  ('catalog-machine-hip-thrust', 'catalog', 'exercises.machineHipThrust', 'glutes'),
  ('catalog-single-leg-hip-thrust', 'catalog', 'exercises.singleLegHipThrust', 'glutes'),
  ('catalog-glute-bridge', 'catalog', 'exercises.gluteBridge', 'glutes'),
  ('catalog-frog-pump', 'catalog', 'exercises.frogPump', 'glutes'),
  ('catalog-cable-kickback', 'catalog', 'exercises.cableKickback', 'glutes'),
  ('catalog-cable-pull-through', 'catalog', 'exercises.cablePullThrough', 'glutes'),
  ('catalog-reverse-hyperextension', 'catalog', 'exercises.reverseHyperextension', 'glutes'),
  ('catalog-hip-abduction', 'catalog', 'exercises.hipAbduction', 'glutes'),
  ('catalog-cable-hip-abduction', 'catalog', 'exercises.cableHipAbduction', 'glutes'),
  ('catalog-hip-adduction', 'catalog', 'exercises.hipAdduction', 'glutes'),
  ('catalog-sumo-squat', 'catalog', 'exercises.sumoSquat', 'glutes'),
  ('catalog-curtsy-lunge', 'catalog', 'exercises.curtsyLunge', 'glutes'),
  ('catalog-standing-calf-raise', 'catalog', 'exercises.standingCalfRaise', 'calves'),
  ('catalog-seated-calf-raise', 'catalog', 'exercises.seatedCalfRaise', 'calves'),
  ('catalog-leg-press-calf-raise', 'catalog', 'exercises.legPressCalfRaise', 'calves'),
  ('catalog-smith-calf-raise', 'catalog', 'exercises.smithCalfRaise', 'calves'),
  ('catalog-single-leg-calf-raise', 'catalog', 'exercises.singleLegCalfRaise', 'calves'),
  ('catalog-donkey-calf-raise', 'catalog', 'exercises.donkeyCalfRaise', 'calves'),
  ('catalog-tibialis-raise', 'catalog', 'exercises.tibialisRaise', 'calves'),
  ('catalog-plank', 'catalog', 'exercises.plank', 'core'),
  ('catalog-side-plank', 'catalog', 'exercises.sidePlank', 'core'),
  ('catalog-crunch', 'catalog', 'exercises.crunch', 'core'),
  ('catalog-bicycle-crunch', 'catalog', 'exercises.bicycleCrunch', 'core'),
  ('catalog-cable-crunch', 'catalog', 'exercises.cableCrunch', 'core'),
  ('catalog-machine-crunch', 'catalog', 'exercises.machineCrunch', 'core'),
  ('catalog-decline-sit-up', 'catalog', 'exercises.declineSitUp', 'core'),
  ('catalog-hanging-leg-raise', 'catalog', 'exercises.hangingLegRaise', 'core'),
  ('catalog-hanging-knee-raise', 'catalog', 'exercises.hangingKneeRaise', 'core'),
  ('catalog-lying-leg-raise', 'catalog', 'exercises.lyingLegRaise', 'core'),
  ('catalog-ab-wheel-rollout', 'catalog', 'exercises.abWheelRollout', 'core'),
  ('catalog-russian-twist', 'catalog', 'exercises.russianTwist', 'core'),
  ('catalog-dead-bug', 'catalog', 'exercises.deadBug', 'core'),
  ('catalog-hollow-hold', 'catalog', 'exercises.hollowHold', 'core'),
  ('catalog-dragon-flag', 'catalog', 'exercises.dragonFlag', 'core'),
  ('catalog-pallof-press', 'catalog', 'exercises.pallofPress', 'core'),
  ('catalog-cable-woodchopper', 'catalog', 'exercises.cableWoodchopper', 'core'),
  ('catalog-mountain-climber', 'catalog', 'exercises.mountainClimber', 'core'),
  ('catalog-farmers-walk', 'catalog', 'exercises.farmersWalk', 'core')
ON CONFLICT (id) DO NOTHING;
`;

/** Machine variants missing from the catalog (the user's own routines use them). */
const machineVariantsSeed = `
INSERT INTO exercises (id, name_kind, name_value, primary_muscle_group) VALUES
  ('catalog-machine-lat-pulldown', 'catalog', 'exercises.machineLatPulldown', 'back'),
  ('catalog-pronated-grip-machine-row', 'catalog', 'exercises.pronatedGripMachineRow', 'back'),
  ('catalog-horizontal-leg-press', 'catalog', 'exercises.horizontalLegPress', 'quads'),
  ('catalog-machine-decline-chest-press', 'catalog', 'exercises.machineDeclineChestPress', 'chest')
ON CONFLICT (id) DO NOTHING;
`;

/**
 * Cardio: exercises logged by time instead of weight × reps.
 * SQLite can't change a CHECK constraint, so workout_sets is rebuilt (copy, drop, rename)
 * to allow sets with a duration and no weight or reps. Runs inside the migration transaction.
 */
const durationTrackingSchema = `
ALTER TABLE exercises ADD COLUMN tracking TEXT NOT NULL DEFAULT 'weightReps'
  CHECK (tracking IN ('weightReps', 'duration'));
ALTER TABLE routine_exercises ADD COLUMN target_duration_seconds INTEGER
  CHECK (target_duration_seconds IS NULL OR target_duration_seconds BETWEEN 60 AND 10800);
ALTER TABLE session_exercises ADD COLUMN tracking TEXT NOT NULL DEFAULT 'weightReps'
  CHECK (tracking IN ('weightReps', 'duration'));
ALTER TABLE session_exercises ADD COLUMN target_duration_seconds INTEGER;

CREATE TABLE workout_sets_new (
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
  duration_seconds INTEGER,
  CHECK (
    status = 'pending'
    OR (completed_at IS NOT NULL AND duration_seconds IS NULL
        AND weight_kg IS NOT NULL AND weight_kg >= 0 AND reps IS NOT NULL AND reps > 0)
    OR (completed_at IS NOT NULL AND duration_seconds IS NOT NULL AND duration_seconds > 0
        AND weight_kg IS NULL AND reps IS NULL AND rpe IS NULL)
  ),
  CHECK (rpe IS NULL OR rpe BETWEEN 6 AND 10)
);
INSERT INTO workout_sets_new (id, session_exercise_id, position, kind, status, weight_kg, reps,
  rpe, completed_at, rest_seconds)
SELECT id, session_exercise_id, position, kind, status, weight_kg, reps, rpe, completed_at,
  rest_seconds
FROM workout_sets;
DROP TABLE workout_sets;
ALTER TABLE workout_sets_new RENAME TO workout_sets;
CREATE INDEX idx_workout_sets_session_exercise ON workout_sets (session_exercise_id);

INSERT INTO exercises (id, name_kind, name_value, primary_muscle_group, tracking) VALUES
  ('catalog-incline-treadmill-walk', 'catalog', 'exercises.inclineTreadmillWalk', 'cardio', 'duration'),
  ('catalog-treadmill-run', 'catalog', 'exercises.treadmillRun', 'cardio', 'duration'),
  ('catalog-stationary-bike', 'catalog', 'exercises.stationaryBike', 'cardio', 'duration'),
  ('catalog-elliptical', 'catalog', 'exercises.elliptical', 'cardio', 'duration'),
  ('catalog-rowing-machine', 'catalog', 'exercises.rowingMachine', 'cardio', 'duration'),
  ('catalog-stair-climber', 'catalog', 'exercises.stairClimber', 'cardio', 'duration')
ON CONFLICT (id) DO NOTHING;
`;

/**
 * Your local profile and preferences: one row (id = 1) with typed columns, so the database
 * itself rejects invalid values. Created with the defaults.
 */
const profileSchema = `
CREATE TABLE profile (
  id INTEGER PRIMARY KEY NOT NULL CHECK (id = 1),
  display_name TEXT CHECK (display_name IS NULL OR length(display_name) BETWEEN 1 AND 40),
  training_level TEXT NOT NULL DEFAULT 'intermediate'
    CHECK (training_level IN ('beginner', 'intermediate', 'advanced')),
  weekly_goal INTEGER NOT NULL DEFAULT 3 CHECK (weekly_goal BETWEEN 1 AND 7),
  language TEXT NOT NULL DEFAULT 'system' CHECK (language IN ('system', 'es', 'en')),
  weight_unit TEXT NOT NULL DEFAULT 'kg' CHECK (weight_unit IN ('kg', 'lb'))
);
INSERT INTO profile (id) VALUES (1);
`;

/** Ordered list of migrations. Never edit one that has shipped: add a new one instead. */
/**
 * Routines planned every week on a weekday (one row per weekday). Occurrences aren't stored:
 * they're worked out for the days on screen. Skips remove a single day from a series.
 */
const recurringWorkoutsSchema = `
CREATE TABLE recurring_workouts (
  id TEXT PRIMARY KEY NOT NULL,
  routine_id TEXT NOT NULL REFERENCES routines (id) ON DELETE CASCADE,
  weekday INTEGER NOT NULL CHECK (weekday BETWEEN 1 AND 7),
  starts_on TEXT NOT NULL CHECK (length(starts_on) = 10 AND starts_on GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]'),
  ends_on TEXT CHECK (ends_on IS NULL OR (length(ends_on) = 10 AND ends_on GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]' AND ends_on >= starts_on)),
  created_at TEXT NOT NULL
);

CREATE INDEX idx_recurring_workouts_routine ON recurring_workouts (routine_id);

CREATE TABLE recurring_workout_skips (
  id TEXT PRIMARY KEY NOT NULL,
  recurring_workout_id TEXT NOT NULL REFERENCES recurring_workouts (id) ON DELETE CASCADE,
  skipped_date TEXT NOT NULL CHECK (length(skipped_date) = 10 AND skipped_date GLOB '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]'),
  UNIQUE (recurring_workout_id, skipped_date)
);
`;

/**
 * A technique GIF per exercise (catalog or your own), as a link you paste. Its own table so
 * catalog exercises can have one too, and so it travels in backups.
 */
const exerciseMediaSchema = `
CREATE TABLE exercise_media (
  id TEXT PRIMARY KEY NOT NULL,
  exercise_id TEXT NOT NULL UNIQUE REFERENCES exercises (id) ON DELETE CASCADE,
  gif_url TEXT NOT NULL CHECK (gif_url LIKE 'https://%' AND length(gif_url) <= 2048),
  updated_at TEXT NOT NULL
);
`;

/**
 * What each exercise is done with ("material"). Your own exercises from before keep it empty.
 * Catalog exercises get the usual gym version (e.g. lunges with dumbbells).
 */
function catalogEquipmentUpdates(): string {
  return Object.entries(catalogEquipment)
    .map(([id, equipment]) => `UPDATE exercises SET equipment = '${equipment}' WHERE id = '${id}';`)
    .join('\n');
}

const exerciseEquipmentSchema = `
ALTER TABLE exercises ADD COLUMN equipment TEXT CHECK (
  equipment IS NULL OR equipment IN ('barbell', 'dumbbell', 'machine', 'cable', 'smith', 'kettlebell', 'bodyweight', 'band', 'cardioMachine', 'other')
);

${catalogEquipmentUpdates()}
`;

export const migrations: readonly string[] = [
  initialSchema,
  exerciseCatalogSeed,
  plannedWorkoutsSchema,
  exerciseNotesSchema,
  exerciseCatalogExpansion,
  machineVariantsSeed,
  durationTrackingSchema,
  profileSchema,
  recurringWorkoutsSchema,
  exerciseMediaSchema,
  exerciseEquipmentSchema,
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
