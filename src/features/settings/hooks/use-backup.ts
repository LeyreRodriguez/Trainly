import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';

import {
  type Backup,
  type BackupError,
  createBackup,
  parseBackup,
  serializeBackup,
} from '@/domain/backup';
import { nowIso } from '@/domain/ids';
import {
  deleteAllUserData,
  listCatalogExerciseIds,
  readBackupData,
  replaceAllData,
} from '@/lib/database/repositories/backup-repository';
import { loadSafetyBackup, saveSafetyBackup } from '@/lib/storage/safety-backup';

export type ImportError = BackupError | 'importFailed' | 'noSafetyBackup';

export type ParsedImport = { ok: true; backup: Backup } | { ok: false; error: ImportError };

/** Export and import of all your data. Never logs the data itself, only that something failed. */
export function useBackup() {
  const db = useSQLiteContext();
  const [isBusy, setIsBusy] = useState(false);

  async function exportJson(): Promise<string> {
    return serializeBackup(createBackup(await readBackupData(db), nowIso()));
  }

  async function parse(text: string): Promise<ParsedImport> {
    try {
      return parseBackup(text, await listCatalogExerciseIds(db));
    } catch {
      console.error('Failed to read backup');
      return { ok: false, error: 'importFailed' };
    }
  }

  async function parseSafetyBackup(): Promise<ParsedImport> {
    const text = await loadSafetyBackup();
    return text === null ? { ok: false, error: 'noSafetyBackup' } : parse(text);
  }

  /** Keeps a copy of the current data, then replaces it. Returns false if anything failed. */
  async function replaceWith(backup: Backup): Promise<boolean> {
    setIsBusy(true);
    try {
      await saveSafetyBackup(await exportJson());
      await replaceAllData(db, backup);
      return true;
    } catch {
      console.error('Failed to import backup');
      return false;
    } finally {
      setIsBusy(false);
    }
  }

  /**
   * Keeps a copy of the current data (so "Deshacer la última importación" can bring it back),
   * then deletes it all. Returns false if anything failed.
   */
  async function deleteAll(): Promise<boolean> {
    setIsBusy(true);
    try {
      await saveSafetyBackup(await exportJson());
      await deleteAllUserData(db);
      return true;
    } catch {
      console.error('Failed to delete data');
      return false;
    } finally {
      setIsBusy(false);
    }
  }

  return { isBusy, exportJson, parse, parseSafetyBackup, replaceWith, deleteAll };
}
