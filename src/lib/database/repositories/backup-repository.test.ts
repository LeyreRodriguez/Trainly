/**
 * @jest-environment node
 */
import type { SQLiteDatabase } from 'expo-sqlite';

import { backupSections, backupTables } from '@/domain/backup';
import { migrations } from '@/lib/database/migrations';

import { deleteAllUserData } from './backup-repository';

type Statement = { run: (...params: unknown[]) => unknown; get: () => unknown };
type DatabaseSync = { exec: (sql: string) => void; prepare: (sql: string) => Statement };
const { DatabaseSync } = require('node:sqlite') as {
  DatabaseSync: new (path: string) => DatabaseSync;
};

function migratedDatabase(): DatabaseSync {
  const db = new DatabaseSync(':memory:');
  db.exec('PRAGMA foreign_keys = ON;');
  for (const migration of migrations) {
    db.exec(migration);
  }
  return db;
}

/** The two expo-sqlite methods the function uses, on top of Node's SQLite. */
function asExpoDatabase(db: DatabaseSync): SQLiteDatabase {
  return {
    runAsync: async (sql: string, ...params: unknown[]) => db.prepare(sql).run(...params),
    withTransactionAsync: async (task: () => Promise<void>) => {
      db.exec('BEGIN');
      try {
        await task();
        db.exec('COMMIT');
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    },
  } as unknown as SQLiteDatabase;
}

const count = (db: DatabaseSync, sql: string) => (db.prepare(sql).get() as { n: number }).n;

describe('deleteAllUserData', () => {
  it('leaves the catalog and an empty, default app', async () => {
    const db = migratedDatabase();
    const catalogBefore = count(
      db,
      "SELECT count(*) AS n FROM exercises WHERE name_kind = 'catalog'",
    );
    db.exec(`
      INSERT INTO exercises (id, name_kind, name_value, primary_muscle_group, tracking)
        VALUES ('c1', 'custom', 'Mine', 'back', 'weightReps');
      INSERT INTO exercise_media (id, exercise_id, gif_url, updated_at)
        VALUES ('m1', 'catalog-back-squat', 'https://example.com/a.gif', 't');
      UPDATE profile SET display_name = 'Leyre', weekly_goal = 5, language = 'en', weight_unit = 'lb';
    `);

    await deleteAllUserData(asExpoDatabase(db));

    expect(count(db, "SELECT count(*) AS n FROM exercises WHERE name_kind = 'catalog'")).toBe(
      catalogBefore,
    );
    for (const section of backupSections) {
      const { table } = backupTables[section];
      const where = section === 'customExercises' ? " WHERE name_kind = 'custom'" : '';
      expect(count(db, `SELECT count(*) AS n FROM ${table}${where}`)).toBe(0);
    }
    expect(db.prepare('SELECT * FROM profile').get()).toEqual({
      id: 1,
      display_name: null,
      training_level: 'intermediate',
      weekly_goal: 3,
      language: 'system',
      weight_unit: 'kg',
    });
  });
});
