import type { SQLiteDatabase } from 'expo-sqlite';

import {
  defaultProfile,
  type LanguagePreference,
  type Profile,
  type TrainingLevel,
  type WeightUnit,
} from '@/domain/profile';

export type ProfileRow = {
  display_name: string | null;
  training_level: TrainingLevel;
  weekly_goal: number;
  language: LanguagePreference;
  weight_unit: WeightUnit;
};

export function toProfile(row: ProfileRow): Profile {
  return {
    displayName: row.display_name,
    trainingLevel: row.training_level,
    weeklyGoal: row.weekly_goal,
    language: row.language,
    weightUnit: row.weight_unit,
  };
}

export async function getProfile(db: SQLiteDatabase): Promise<Profile> {
  const row = await db.getFirstAsync<ProfileRow>(
    'SELECT display_name, training_level, weekly_goal, language, weight_unit FROM profile WHERE id = 1',
  );
  return row ? toProfile(row) : defaultProfile;
}

export async function saveProfile(db: SQLiteDatabase, profile: Profile): Promise<void> {
  await db.runAsync(
    `INSERT INTO profile (id, display_name, training_level, weekly_goal, language, weight_unit)
     VALUES (1, ?, ?, ?, ?, ?)
     ON CONFLICT (id) DO UPDATE SET
       display_name = excluded.display_name,
       training_level = excluded.training_level,
       weekly_goal = excluded.weekly_goal,
       language = excluded.language,
       weight_unit = excluded.weight_unit`,
    profile.displayName,
    profile.trainingLevel,
    profile.weeklyGoal,
    profile.language,
    profile.weightUnit,
  );
}
