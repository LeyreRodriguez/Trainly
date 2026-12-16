/**
 * @jest-environment node
 */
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
