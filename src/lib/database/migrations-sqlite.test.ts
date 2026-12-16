/**
 * @jest-environment node
 */
import { equipmentTypes } from '@/domain/exercise';
import { migrations } from './migrations';

/** The bit of Node's built-in SQLite these tests use (the app has no Node type definitions). */
type DatabaseSync = {
  exec: (sql: string) => void;
  prepare: (sql: string) => { all: () => unknown[]; get: () => unknown };
};
const { DatabaseSync } = require('node:sqlite') as {
  DatabaseSync: new (path: string) => DatabaseSync;
};

/** Runs every migration on a real in-memory SQLite database. */
function migratedDatabase(): DatabaseSync {
  const db = new DatabaseSync(':memory:');
  db.exec('PRAGMA foreign_keys = ON;');
  for (const migration of migrations) {
    db.exec(migration);
  }
  return db;
}

describe('profile migration', () => {
  it('creates one profile row with the defaults', () => {
    const db = migratedDatabase();
    expect(db.prepare('SELECT * FROM profile').all()).toEqual([
      {
        id: 1,
        display_name: null,
        training_level: 'intermediate',
        weekly_goal: 3,
        language: 'system',
        weight_unit: 'kg',
      },
    ]);
  });

  it('accepts valid values', () => {
    const db = migratedDatabase();
    db.exec(
      "UPDATE profile SET display_name = 'Leyre', training_level = 'advanced', weekly_goal = 7, language = 'en', weight_unit = 'lb'",
    );
    expect(db.prepare('SELECT weekly_goal, weight_unit FROM profile').get()).toEqual({
      weekly_goal: 7,
      weight_unit: 'lb',
    });
  });

  it.each([
    ['a second row', 'INSERT INTO profile (id) VALUES (2)'],
    ['an empty name', "UPDATE profile SET display_name = ''"],
    ['a name over 40 characters', `UPDATE profile SET display_name = '${'x'.repeat(41)}'`],
    ['an unknown level', "UPDATE profile SET training_level = 'pro'"],
    ['a goal of 0', 'UPDATE profile SET weekly_goal = 0'],
    ['a goal of 8', 'UPDATE profile SET weekly_goal = 8'],
    ['an unknown language', "UPDATE profile SET language = 'fr'"],
    ['an unknown unit', "UPDATE profile SET weight_unit = 'st'"],
  ])('rejects %s', (_, sql) => {
    expect(() => migratedDatabase().exec(sql)).toThrow();
  });
});

describe('weekly plans migration', () => {
  function withSeries(): DatabaseSync {
    const db = migratedDatabase();
    db.exec(
      "INSERT INTO routines (id, name, created_at, updated_at) VALUES ('r1', 'Pierna', 't', 't');" +
        "INSERT INTO recurring_workouts (id, routine_id, weekday, starts_on, created_at) VALUES ('rw1', 'r1', 1, '2026-12-14', 't');" +
        "INSERT INTO recurring_workout_skips (id, recurring_workout_id, skipped_date) VALUES ('sk1', 'rw1', '2026-12-21');",
    );
    return db;
  }

  it.each([
    ['a weekday of 0', 'UPDATE recurring_workouts SET weekday = 0'],
    ['a weekday of 8', 'UPDATE recurring_workouts SET weekday = 8'],
    ['an end before the start', "UPDATE recurring_workouts SET ends_on = '2026-12-13'"],
    ['a malformed date', "UPDATE recurring_workouts SET starts_on = '14/12/2026'"],
    [
      'the same day skipped twice',
      "INSERT INTO recurring_workout_skips (id, recurring_workout_id, skipped_date) VALUES ('sk2', 'rw1', '2026-12-21')",
    ],
    [
      'a series of a missing routine',
      "INSERT INTO recurring_workouts (id, routine_id, weekday, starts_on, created_at) VALUES ('rw2', 'nope', 1, '2026-12-14', 't')",
    ],
  ])('rejects %s', (_, sql) => {
    expect(() => withSeries().exec(sql)).toThrow();
  });

  it('removes the series and its skipped days with the routine', () => {
    const db = withSeries();
    db.exec("DELETE FROM routines WHERE id = 'r1'");
    expect(db.prepare('SELECT * FROM recurring_workouts').all()).toEqual([]);
    expect(db.prepare('SELECT * FROM recurring_workout_skips').all()).toEqual([]);
  });
});

describe('exercise GIFs migration', () => {
  const insert = (id: string, exerciseId: string, url: string) =>
    `INSERT INTO exercise_media (id, exercise_id, gif_url, updated_at) VALUES ('${id}', '${exerciseId}', '${url}', 't')`;
  const catalogId = () =>
    (
      migratedDatabase()
        .prepare("SELECT id FROM exercises WHERE name_kind = 'catalog' LIMIT 1")
        .get() as { id: string }
    ).id;

  it('stores a secure link for a catalog exercise', () => {
    const db = migratedDatabase();
    db.exec(insert('m1', catalogId(), 'https://example.com/a.gif'));
    expect(db.prepare('SELECT gif_url FROM exercise_media').all()).toEqual([
      { gif_url: 'https://example.com/a.gif' },
    ]);
  });

  it.each([
    [
      'plain http',
      (db: DatabaseSync) => db.exec(insert('m1', catalogId(), 'http://example.com/a.gif')),
    ],
    [
      'a missing exercise',
      (db: DatabaseSync) => db.exec(insert('m1', 'nope', 'https://example.com/a.gif')),
    ],
    [
      'two GIFs for one exercise',
      (db: DatabaseSync) => {
        db.exec(insert('m1', catalogId(), 'https://example.com/a.gif'));
        db.exec(insert('m2', catalogId(), 'https://example.com/b.gif'));
      },
    ],
  ])('rejects %s', (_, run) => {
    expect(() => run(migratedDatabase())).toThrow();
  });
});

describe('exercise equipment migration', () => {
  it('gives every catalog exercise its equipment', () => {
    const db = migratedDatabase();
    expect(
      db
        .prepare("SELECT id FROM exercises WHERE name_kind = 'catalog' AND equipment IS NULL")
        .all(),
    ).toEqual([]);
  });

  it('only uses known equipment', () => {
    const rows = migratedDatabase().prepare('SELECT DISTINCT equipment FROM exercises').all() as {
      equipment: string;
    }[];
    for (const { equipment } of rows) {
      expect(equipmentTypes).toContain(equipment);
    }
  });

  it.each([
    ['catalog-back-squat', 'barbell'],
    ['catalog-lateral-raise', 'dumbbell'],
    ['catalog-leg-press', 'machine'],
    ['catalog-face-pull', 'cable'],
    ['catalog-smith-squat', 'smith'],
    ['catalog-pull-up', 'bodyweight'],
    ['catalog-treadmill-run', 'cardioMachine'],
  ])('%s is done with %s', (id, equipment) => {
    expect(
      migratedDatabase().prepare(`SELECT equipment FROM exercises WHERE id = '${id}'`).get(),
    ).toEqual({ equipment });
  });

  it('rejects unknown equipment and keeps it empty for your own exercises', () => {
    const db = migratedDatabase();
    expect(() =>
      db.exec("UPDATE exercises SET equipment = 'trampoline' WHERE id = 'catalog-pull-up'"),
    ).toThrow();
    db.exec(
      "INSERT INTO exercises (id, name_kind, name_value, primary_muscle_group, tracking) VALUES ('c1', 'custom', 'Mine', 'back', 'weightReps')",
    );
    expect(db.prepare("SELECT equipment FROM exercises WHERE id = 'c1'").get()).toEqual({
      equipment: null,
    });
  });
});

describe('upgrading a database from before weekly plans', () => {
  it('keeps your data and adds the new tables and columns', () => {
    const db = new DatabaseSync(':memory:');
    db.exec('PRAGMA foreign_keys = ON;');
    const profileIndex = migrations.findIndex((sql) => sql.includes('CREATE TABLE profile'));
    for (const migration of migrations.slice(0, profileIndex + 1)) {
      db.exec(migration);
    }
    db.exec(
      "INSERT INTO exercises (id, name_kind, name_value, primary_muscle_group, tracking) VALUES ('c1', 'custom', 'Mine', 'back', 'weightReps')",
    );
    db.exec("UPDATE profile SET weekly_goal = 5, weight_unit = 'lb'");

    for (const migration of migrations.slice(profileIndex + 1)) {
      db.exec(migration);
    }

    expect(db.prepare("SELECT name_value, equipment FROM exercises WHERE id = 'c1'").get()).toEqual(
      { name_value: 'Mine', equipment: null },
    );
    expect(db.prepare('SELECT weekly_goal, weight_unit FROM profile').get()).toEqual({
      weekly_goal: 5,
      weight_unit: 'lb',
    });
    expect(
      db
        .prepare(
          "SELECT count(*) AS n FROM exercises WHERE name_kind = 'catalog' AND equipment IS NULL",
        )
        .get(),
    ).toEqual({ n: 0 });
    expect(db.prepare('SELECT count(*) AS n FROM recurring_workouts').get()).toEqual({ n: 0 });
  });
});
