import {
  type BackupRow,
  type BackupSection,
  createBackup,
  parseBackup,
  serializeBackup,
  summarizeBackup,
} from './backup';

const catalogIds = new Set(['catalog-back-squat']);
const exportedAt = '2026-12-16T10:00:00.000Z';

function sampleData(): Record<BackupSection, BackupRow[]> {
  return {
    customExercises: [
      {
        id: 'custom-1',
        name_kind: 'custom',
        name_value: 'Remo Meadows',
        primary_muscle_group: 'back',
        tracking: 'weightReps',
        archived_at: null,
      },
    ],
    routines: [
      {
        id: 'r1',
        name: 'Pierna',
        created_at: exportedAt,
        updated_at: exportedAt,
        archived_at: null,
      },
      {
        id: 'r2',
        name: 'Vieja',
        created_at: exportedAt,
        updated_at: exportedAt,
        archived_at: exportedAt,
      },
    ],
    routineExercises: [
      {
        id: 're1',
        routine_id: 'r1',
        exercise_id: 'catalog-back-squat',
        position: 0,
        warmup_sets: 1,
        working_sets: 3,
        target_reps_min: 6,
        target_reps_max: 8,
        target_rest_seconds: 150,
        target_duration_seconds: null,
        notes: 'Superserie',
      },
    ],
    plannedWorkouts: [
      { id: 'p1', routine_id: 'r1', scheduled_date: '2026-12-18', created_at: exportedAt },
    ],
    recurringWorkouts: [
      {
        id: 'rw1',
        routine_id: 'r1',
        weekday: 1,
        starts_on: '2026-12-14',
        ends_on: null,
        created_at: exportedAt,
      },
    ],
    exerciseMedia: [
      {
        id: 'm1',
        exercise_id: 'catalog-back-squat',
        gif_url: 'https://example.com/squat.gif',
        updated_at: exportedAt,
      },
    ],
    recurringWorkoutSkips: [{ id: 'sk1', recurring_workout_id: 'rw1', skipped_date: '2026-12-21' }],
    sessions: [
      {
        id: 's1',
        routine_id: 'r1',
        routine_name: 'Pierna',
        status: 'completed',
        started_at: exportedAt,
        finished_at: exportedAt,
        discarded_at: null,
      },
    ],
    sessionExercises: [
      {
        id: 'se1',
        session_id: 's1',
        exercise_id: 'custom-1',
        exercise_name_kind: 'custom',
        exercise_name_value: 'Remo Meadows',
        position: 0,
        target_reps_min: 8,
        target_reps_max: 12,
        target_rest_seconds: 90,
        tracking: 'weightReps',
        target_duration_seconds: null,
        notes: null,
      },
    ],
    sets: [
      {
        id: 'w1',
        session_exercise_id: 'se1',
        position: 0,
        kind: 'working',
        status: 'completed',
        weight_kg: 62.5,
        reps: 10,
        rpe: 8.5,
        completed_at: exportedAt,
        rest_seconds: 90,
        duration_seconds: null,
      },
      {
        id: 'w2',
        session_exercise_id: 'se1',
        position: 1,
        kind: 'working',
        status: 'pending',
        weight_kg: null,
        reps: null,
        rpe: null,
        completed_at: null,
        rest_seconds: null,
        duration_seconds: null,
      },
    ],
  };
}

const text = () => serializeBackup(createBackup(sampleData(), exportedAt));

/** Parses the sample after changing its JSON. */
function parseChanged(change: (json: Record<string, any>) => void) {
  const json = JSON.parse(text());
  change(json);
  return parseBackup(JSON.stringify(json), catalogIds);
}

describe('backup round trip', () => {
  it('reads back exactly what was written', () => {
    expect(parseBackup(text(), catalogIds)).toEqual({
      ok: true,
      backup: createBackup(sampleData(), exportedAt),
    });
  });

  it('accepts an empty backup', () => {
    const empty = Object.fromEntries(
      Object.keys(sampleData()).map((section) => [section, []]),
    ) as unknown as Record<BackupSection, BackupRow[]>;
    expect(parseBackup(serializeBackup(createBackup(empty, exportedAt)), catalogIds).ok).toBe(true);
  });
});

describe('parseBackup rejects', () => {
  it('text that is not JSON or not a Trainly backup', () => {
    expect(parseBackup('{oops', catalogIds)).toEqual({ ok: false, error: 'invalidJson' });
    expect(parseBackup('[]', catalogIds)).toEqual({ ok: false, error: 'notABackup' });
    expect(parseChanged((json) => (json.app = 'other'))).toEqual({
      ok: false,
      error: 'notABackup',
    });
  });

  it('another version', () => {
    expect(parseChanged((json) => (json.version = 4))).toEqual({
      ok: false,
      error: 'unsupportedVersion',
    });
  });

  it.each<[string, (json: Record<string, any>) => void]>([
    ['an unknown top-level key', (json) => (json.extra = true)],
    ['a missing table', (json) => delete json.data.sets],
    ['an unknown table', (json) => (json.data.users = [])],
    ['a table that is not a list', (json) => (json.data.routines = {})],
    ['an unknown column', (json) => (json.data.routines[0].color = 'red')],
    ['a missing column', (json) => delete json.data.routines[0].archived_at],
    ['a wrong type', (json) => (json.data.sets[0].reps = '10')],
    ['a decimal where an integer goes', (json) => (json.data.sets[0].reps = 10.5)],
    ['a value outside its list', (json) => (json.data.sessions[0].status = 'paused')],
    [
      'a catalog exercise among custom ones',
      (json) => (json.data.customExercises[0].name_kind = 'catalog'),
    ],
    ['null in a required column', (json) => (json.data.routines[0].name = null)],
  ])('%s', (_, change) => {
    expect(parseChanged(change)).toEqual({ ok: false, error: 'invalidData' });
  });

  it.each<[string, (json: Record<string, any>) => void]>([
    ['a set of a missing exercise', (json) => (json.data.sets[0].session_exercise_id = 'nope')],
    ['a plan of a missing routine', (json) => (json.data.plannedWorkouts[0].routine_id = 'nope')],
    [
      'a weekly plan of a missing routine',
      (json) => (json.data.recurringWorkouts[0].routine_id = 'nope'),
    ],
    [
      'a skipped day of a missing series',
      (json) => (json.data.recurringWorkoutSkips[0].recurring_workout_id = 'nope'),
    ],
    ['repeated ids', (json) => (json.data.sets[1].id = 'w1')],
  ])('%s', (_, change) => {
    expect(parseChanged(change)).toEqual({ ok: false, error: 'brokenReferences' });
  });

  it('a GIF of an exercise that is neither in the backup nor in the catalog', () => {
    expect(parseChanged((json) => (json.data.exerciseMedia[0].exercise_id = 'gone'))).toEqual({
      ok: false,
      error: 'unknownExercise',
    });
  });

  it('exercises that are neither in the backup nor in the catalog', () => {
    expect(parseChanged((json) => (json.data.routineExercises[0].exercise_id = 'gone'))).toEqual({
      ok: false,
      error: 'unknownExercise',
    });
  });
});

describe('summarizeBackup', () => {
  it('counts what the confirmation shows', () => {
    expect(summarizeBackup(createBackup(sampleData(), exportedAt))).toEqual({
      exportedAt,
      routines: 1,
      completedWorkouts: 1,
      loggedSets: 1,
      customExercises: 1,
      plannedWorkouts: 1,
      weeklyPlans: 1,
      gifs: 1,
    });
  });
});

describe('version 1 backups (before weekly plans)', () => {
  function versionOne() {
    const json = JSON.parse(text());
    json.version = 1;
    delete json.data.recurringWorkouts;
    delete json.data.recurringWorkoutSkips;
    delete json.data.exerciseMedia;
    return json;
  }

  it('are still read, with no weekly plans', () => {
    const result = parseBackup(JSON.stringify(versionOne()), catalogIds);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.backup.version).toBe(3);
      expect(result.backup.data.exerciseMedia).toEqual([]);
      expect(result.backup.data.recurringWorkouts).toEqual([]);
      expect(result.backup.data.recurringWorkoutSkips).toEqual([]);
      expect(result.backup.data.plannedWorkouts).toHaveLength(1);
    }
  });

  it('must not contain the newer tables', () => {
    const json = versionOne();
    json.data.recurringWorkouts = [];
    expect(parseBackup(JSON.stringify(json), catalogIds)).toEqual({
      ok: false,
      error: 'invalidData',
    });
  });
});

describe('version 2 backups (before exercise GIFs)', () => {
  it('are still read, with no GIFs', () => {
    const json = JSON.parse(text());
    json.version = 2;
    delete json.data.exerciseMedia;
    const result = parseBackup(JSON.stringify(json), catalogIds);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.backup.data.exerciseMedia).toEqual([]);
      expect(result.backup.data.recurringWorkouts).toHaveLength(1);
    }
  });
});
