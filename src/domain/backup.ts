import type { IsoDateTime } from './ids';

/**
 * Backup file format. Rows are copied as they are stored, table by table, so a backup
 * restores exactly what was saved. Catalog exercises are not included: the app ships them.
 * Bump `backupVersion` (and keep reading older ones) whenever a table changes.
 */
export const backupVersion = 3;
export const backupApp = 'trainly';

type ColumnType = 'string' | 'string?' | 'integer' | 'integer?' | 'number?' | readonly string[]; // one of these values

const tracking = ['weightReps', 'duration'] as const;

/** Every column of every table in the backup, in insert order (parents before children). */
export const backupTables = {
  customExercises: {
    table: 'exercises',
    columns: {
      id: 'string',
      name_kind: ['custom'],
      name_value: 'string',
      primary_muscle_group: [
        'chest',
        'back',
        'shoulders',
        'biceps',
        'triceps',
        'quads',
        'hamstrings',
        'glutes',
        'calves',
        'core',
        'cardio',
      ],
      tracking,
      archived_at: 'string?',
    },
  },
  routines: {
    table: 'routines',
    columns: {
      id: 'string',
      name: 'string',
      created_at: 'string',
      updated_at: 'string',
      archived_at: 'string?',
    },
  },
  routineExercises: {
    table: 'routine_exercises',
    columns: {
      id: 'string',
      routine_id: 'string',
      exercise_id: 'string',
      position: 'integer',
      warmup_sets: 'integer',
      working_sets: 'integer',
      target_reps_min: 'integer',
      target_reps_max: 'integer',
      target_rest_seconds: 'integer',
      target_duration_seconds: 'integer?',
      notes: 'string?',
    },
  },
  plannedWorkouts: {
    table: 'planned_workouts',
    columns: { id: 'string', routine_id: 'string', scheduled_date: 'string', created_at: 'string' },
  },
  recurringWorkouts: {
    table: 'recurring_workouts',
    columns: {
      id: 'string',
      routine_id: 'string',
      weekday: 'integer',
      starts_on: 'string',
      ends_on: 'string?',
      created_at: 'string',
    },
  },
  recurringWorkoutSkips: {
    table: 'recurring_workout_skips',
    columns: { id: 'string', recurring_workout_id: 'string', skipped_date: 'string' },
  },
  exerciseMedia: {
    table: 'exercise_media',
    columns: { id: 'string', exercise_id: 'string', gif_url: 'string', updated_at: 'string' },
  },
  sessions: {
    table: 'workout_sessions',
    columns: {
      id: 'string',
      routine_id: 'string',
      routine_name: 'string',
      status: ['inProgress', 'completed', 'discarded'],
      started_at: 'string',
      finished_at: 'string?',
      discarded_at: 'string?',
    },
  },
  sessionExercises: {
    table: 'session_exercises',
    columns: {
      id: 'string',
      session_id: 'string',
      exercise_id: 'string',
      exercise_name_kind: ['catalog', 'custom'],
      exercise_name_value: 'string',
      position: 'integer',
      target_reps_min: 'integer',
      target_reps_max: 'integer',
      target_rest_seconds: 'integer',
      tracking,
      target_duration_seconds: 'integer?',
      notes: 'string?',
    },
  },
  sets: {
    table: 'workout_sets',
    columns: {
      id: 'string',
      session_exercise_id: 'string',
      position: 'integer',
      kind: ['warmup', 'working'],
      status: ['pending', 'completed'],
      weight_kg: 'number?',
      reps: 'integer?',
      rpe: 'number?',
      completed_at: 'string?',
      rest_seconds: 'integer?',
      duration_seconds: 'integer?',
    },
  },
} as const satisfies Record<string, { table: string; columns: Record<string, ColumnType> }>;

export type BackupSection = keyof typeof backupTables;
export const backupSections = Object.keys(backupTables) as BackupSection[];

/**
 * Tables each older version didn't have yet: version 2 added weekly plans, version 3 the
 * exercise GIFs. An older backup is read as if those tables were empty.
 */
const missingInVersion: Record<number, readonly BackupSection[]> = {
  1: ['recurringWorkouts', 'recurringWorkoutSkips', 'exerciseMedia'],
  2: ['exerciseMedia'],
};

/** A stored row: column name → value. */
export type BackupRow = Record<string, string | number | null>;

export type Backup = {
  app: typeof backupApp;
  version: typeof backupVersion;
  exportedAt: IsoDateTime;
  data: Record<BackupSection, BackupRow[]>;
};

export type BackupError =
  | 'invalidJson'
  | 'notABackup'
  | 'unsupportedVersion'
  | 'invalidData'
  | 'brokenReferences'
  | 'unknownExercise';

export type ParseBackupResult = { ok: true; backup: Backup } | { ok: false; error: BackupError };

export function createBackup(
  data: Record<BackupSection, BackupRow[]>,
  exportedAt: IsoDateTime,
): Backup {
  return { app: backupApp, version: backupVersion, exportedAt, data };
}

export function serializeBackup(backup: Backup): string {
  return JSON.stringify(backup);
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function hasExactKeys(value: Record<string, unknown>, keys: readonly string[]): boolean {
  const own = Object.keys(value);
  return own.length === keys.length && keys.every((key) => Object.hasOwn(value, key));
}

function matchesType(value: unknown, type: ColumnType): boolean {
  if (Array.isArray(type)) {
    return typeof value === 'string' && type.includes(value);
  }
  const optional = (type as string).endsWith('?');
  if (value === null) {
    return optional;
  }
  switch ((type as string).replace('?', '')) {
    case 'string':
      return typeof value === 'string';
    case 'integer':
      return Number.isInteger(value);
    default:
      return typeof value === 'number' && Number.isFinite(value);
  }
}

function isValidRow(value: unknown, columns: Record<string, ColumnType>): value is BackupRow {
  return (
    isPlainObject(value) &&
    hasExactKeys(value, Object.keys(columns)) &&
    Object.entries(columns).every(([column, type]) => matchesType(value[column], type))
  );
}

/** Every reference inside the backup points to a row of the backup (or to a catalog exercise). */
function referencesError(
  data: Record<BackupSection, BackupRow[]>,
  catalogExerciseIds: ReadonlySet<string>,
): BackupError | null {
  const ids = (section: BackupSection) => new Set(data[section].map((row) => row.id));
  const allIdsUnique = backupSections.every(
    (section) => ids(section).size === data[section].length,
  );
  const routines = ids('routines');
  const recurringWorkouts = ids('recurringWorkouts');
  const sessions = ids('sessions');
  const sessionExercises = ids('sessionExercises');
  const parentsExist =
    data.routineExercises.every((row) => routines.has(row.routine_id)) &&
    data.plannedWorkouts.every((row) => routines.has(row.routine_id)) &&
    data.recurringWorkouts.every((row) => routines.has(row.routine_id)) &&
    data.recurringWorkoutSkips.every((row) => recurringWorkouts.has(row.recurring_workout_id)) &&
    data.sessions.every((row) => routines.has(row.routine_id)) &&
    data.sessionExercises.every((row) => sessions.has(row.session_id)) &&
    data.sets.every((row) => sessionExercises.has(row.session_exercise_id));
  if (!allIdsUnique || !parentsExist) {
    return 'brokenReferences';
  }
  const customIds = ids('customExercises');
  const knownExercise = (row: BackupRow) =>
    customIds.has(row.exercise_id) || catalogExerciseIds.has(String(row.exercise_id));
  if (
    !data.routineExercises.every(knownExercise) ||
    !data.sessionExercises.every(knownExercise) ||
    !data.exerciseMedia.every(knownExercise)
  ) {
    return 'unknownExercise';
  }
  return null;
}

/**
 * Reads a backup file strictly: it must be a Trainly backup of a known version (1 or 2), every table
 * present with exactly the expected columns and types, and every reference resolvable.
 * The database's own rules (CHECK constraints, foreign keys) check the rest when importing.
 */
export function parseBackup(
  text: string,
  catalogExerciseIds: ReadonlySet<string>,
): ParseBackupResult {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return { ok: false, error: 'invalidJson' };
  }
  if (!isPlainObject(json) || json.app !== backupApp) {
    return { ok: false, error: 'notABackup' };
  }
  const missing = json.version === backupVersion ? [] : missingInVersion[json.version as number];
  if (typeof json.version !== 'number' || missing === undefined) {
    return { ok: false, error: 'unsupportedVersion' };
  }
  const expectedSections = backupSections.filter((section) => !missing.includes(section));
  if (
    !hasExactKeys(json, ['app', 'version', 'exportedAt', 'data']) ||
    typeof json.exportedAt !== 'string' ||
    !isPlainObject(json.data) ||
    !hasExactKeys(json.data, expectedSections)
  ) {
    return { ok: false, error: 'invalidData' };
  }
  const data: Record<string, unknown> = {
    ...json.data,
    ...Object.fromEntries(missing.map((section) => [section, []])),
  };
  for (const section of backupSections) {
    const rows = data[section];
    const { columns } = backupTables[section];
    if (!Array.isArray(rows) || !rows.every((row) => isValidRow(row, columns))) {
      return { ok: false, error: 'invalidData' };
    }
  }
  const typedData = data as Record<BackupSection, BackupRow[]>;
  const error = referencesError(typedData, catalogExerciseIds);
  if (error) {
    return { ok: false, error };
  }
  return {
    ok: true,
    backup: createBackup(typedData, json.exportedAt),
  };
}

export type BackupSummary = {
  exportedAt: IsoDateTime;
  routines: number;
  completedWorkouts: number;
  loggedSets: number;
  customExercises: number;
  plannedWorkouts: number;
  weeklyPlans: number;
  gifs: number;
};

/** What the import confirmation shows. Archived routines don't count as routines. */
export function summarizeBackup(backup: Backup): BackupSummary {
  const { data } = backup;
  return {
    exportedAt: backup.exportedAt,
    routines: data.routines.filter((row) => row.archived_at === null).length,
    completedWorkouts: data.sessions.filter((row) => row.status === 'completed').length,
    loggedSets: data.sets.filter((row) => row.status === 'completed').length,
    customExercises: data.customExercises.filter((row) => row.archived_at === null).length,
    plannedWorkouts: data.plannedWorkouts.length,
    weeklyPlans: data.recurringWorkouts.length,
    gifs: data.exerciseMedia.length,
  };
}
