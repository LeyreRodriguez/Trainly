import type { SQLiteDatabase } from 'expo-sqlite';

import {
  type Backup,
  type BackupRow,
  type BackupSection,
  backupSections,
  backupTables,
} from '@/domain/backup';

function columnsOf(section: BackupSection): string[] {
  return Object.keys(backupTables[section].columns);
}

/** All of your data, table by table, ready to be put in a backup. Catalog exercises are left out. */
export async function readBackupData(
  db: SQLiteDatabase,
): Promise<Record<BackupSection, BackupRow[]>> {
  const entries = await Promise.all(
    backupSections.map(async (section) => {
      const { table } = backupTables[section];
      const where = section === 'customExercises' ? " WHERE name_kind = 'custom'" : '';
      const rows = await db.getAllAsync<BackupRow>(
        `SELECT ${columnsOf(section).join(', ')} FROM ${table}${where} ORDER BY rowid`,
      );
      return [section, rows] as const;
    }),
  );
  return Object.fromEntries(entries) as Record<BackupSection, BackupRow[]>;
}

/** Ids of the exercises the app ships, which a backup may point to. */
export async function listCatalogExerciseIds(db: SQLiteDatabase): Promise<Set<string>> {
  const rows = await db.getAllAsync<{ id: string }>(
    "SELECT id FROM exercises WHERE name_kind = 'catalog'",
  );
  return new Set(rows.map((row) => row.id));
}

/**
 * Replaces all your data with the backup's in one transaction: if any row breaks a database
 * rule, nothing changes. Catalog exercises stay as they are.
 */
export async function replaceAllData(db: SQLiteDatabase, backup: Backup): Promise<void> {
  await db.withTransactionAsync(async () => {
    // Children first, so no foreign key is left pointing to a deleted row.
    for (const section of [...backupSections].reverse()) {
      const { table } = backupTables[section];
      const where = section === 'customExercises' ? " WHERE name_kind = 'custom'" : '';
      await db.runAsync(`DELETE FROM ${table}${where}`);
    }
    for (const section of backupSections) {
      const { table } = backupTables[section];
      const columns = columnsOf(section);
      const sql = `INSERT INTO ${table} (${columns.join(', ')}) VALUES (${columns.map(() => '?').join(', ')})`;
      for (const row of backup.data[section]) {
        await db.runAsync(sql, ...columns.map((column) => row[column]));
      }
    }
  });
}

/**
 * Deletes all your data in one transaction (and resets your profile to the defaults), so the
 * app is as if just installed. The schema and the exercise catalog stay.
 */
export async function deleteAllUserData(db: SQLiteDatabase): Promise<void> {
  await db.withTransactionAsync(async () => {
    // Children first, so no foreign key is left pointing to a deleted row.
    for (const section of [...backupSections].reverse()) {
      const { table } = backupTables[section];
      const where = section === 'customExercises' ? " WHERE name_kind = 'custom'" : '';
      await db.runAsync(`DELETE FROM ${table}${where}`);
    }
    await db.runAsync('DELETE FROM profile');
    await db.runAsync('INSERT INTO profile (id) VALUES (1)');
  });
}
