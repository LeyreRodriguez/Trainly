import { useSQLiteContext } from 'expo-sqlite';
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

import { defaultProfile, type Profile, type ProfileError, updateProfile } from '@/domain/profile';
import { getProfile, saveProfile } from '@/lib/database/repositories/profile-repository';
import { applyLanguagePreference } from '@/lib/i18n';

export type ProfileStatus = 'loading' | 'error' | 'ready';
export type UpdateProfileError = ProfileError | 'saveFailed';

type ProfileContextValue = {
  status: ProfileStatus;
  /** Defaults until it has loaded, so screens never wait for it. */
  profile: Profile;
  update: (changes: Partial<Profile>) => Promise<UpdateProfileError | null>;
  reload: () => Promise<void>;
};

const ProfileContext = createContext<ProfileContextValue | null>(null);

/** Loads your profile once, applies its language and shares it with every screen. */
export function ProfileProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const [status, setStatus] = useState<ProfileStatus>('loading');
  const [profile, setProfile] = useState<Profile>(defaultProfile);

  const reload = useCallback(async () => {
    try {
      const loaded = await getProfile(db);
      setProfile(loaded);
      applyLanguagePreference(loaded.language);
      setStatus('ready');
    } catch (error: unknown) {
      console.error('Failed to load profile', error);
      setStatus('error');
    }
  }, [db]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const update = useCallback(
    async (changes: Partial<Profile>): Promise<UpdateProfileError | null> => {
      const result = updateProfile(profile, changes);
      if (!result.ok) {
        return result.error;
      }
      try {
        await saveProfile(db, result.profile);
      } catch (error: unknown) {
        console.error('Failed to save profile', error);
        return 'saveFailed';
      }
      setProfile(result.profile);
      applyLanguagePreference(result.profile.language);
      return null;
    },
    [db, profile],
  );

  const value = useMemo(
    () => ({ status, profile, update, reload }),
    [status, profile, update, reload],
  );
  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>;
}

export function useProfile(): ProfileContextValue {
  const value = useContext(ProfileContext);
  if (!value) {
    throw new Error('useProfile must be used inside ProfileProvider');
  }
  return value;
}

/** The weight unit chosen in Ajustes (kg until the profile has loaded). */
export function useWeightUnit() {
  return useProfile().profile.weightUnit;
}
