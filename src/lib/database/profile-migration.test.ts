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
