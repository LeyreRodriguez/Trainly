import Storage from 'expo-sqlite/kv-store';

/** Copy of your data taken automatically right before an import replaced it. */
const safetyBackupKey = 'trainly.safetyBackup';

export async function saveSafetyBackup(json: string): Promise<void> {
  await Storage.setItemAsync(safetyBackupKey, json);
}

export async function loadSafetyBackup(): Promise<string | null> {
  return Storage.getItemAsync(safetyBackupKey);
}
