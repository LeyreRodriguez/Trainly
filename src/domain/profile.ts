/** Your local profile: there are no accounts, it lives only on this phone. */

export type TrainingLevel = 'beginner' | 'intermediate' | 'advanced';
export type LanguagePreference = 'system' | 'es' | 'en';
export type WeightUnit = 'kg' | 'lb';

export const trainingLevels: readonly TrainingLevel[] = ['beginner', 'intermediate', 'advanced'];

export type Profile = {
  /** Null when you haven't set one. */
  displayName: string | null;
  trainingLevel: TrainingLevel;
  /** Workouts per week you aim for, 1–7. */
  weeklyGoal: number;
  language: LanguagePreference;
  weightUnit: WeightUnit;
};

export const maxDisplayNameLength = 40;
export const minWeeklyGoal = 1;
export const maxWeeklyGoal = 7;

export const defaultProfile: Profile = {
  displayName: null,
  trainingLevel: 'intermediate',
  weeklyGoal: 3,
  language: 'system',
  weightUnit: 'kg',
};

export type ProfileError = 'nameTooLong' | 'invalidGoal';

export type ProfileResult = { ok: true; profile: Profile } | { ok: false; error: ProfileError };

/** Trims the name; an empty one means "no name". */
export function normalizeDisplayName(name: string | null): string | null {
  const trimmed = name?.trim().replace(/\s+/g, ' ') ?? '';
  return trimmed.length > 0 ? trimmed : null;
}

/** Applies changes to the profile, keeping it valid. */
export function updateProfile(profile: Profile, changes: Partial<Profile>): ProfileResult {
  const next = { ...profile, ...changes };
  const displayName = normalizeDisplayName(next.displayName);
  if (displayName !== null && displayName.length > maxDisplayNameLength) {
    return { ok: false, error: 'nameTooLong' };
  }
  if (
    !Number.isInteger(next.weeklyGoal) ||
    next.weeklyGoal < minWeeklyGoal ||
    next.weeklyGoal > maxWeeklyGoal
  ) {
    return { ok: false, error: 'invalidGoal' };
  }
  return { ok: true, profile: { ...next, displayName } };
}

/** Up to two initials for the avatar: "Leyre Rodríguez" → "LR", "leyre" → "L". */
export function initials(displayName: string | null): string | null {
  const words = normalizeDisplayName(displayName)?.split(' ') ?? [];
  if (words.length === 0) {
    return null;
  }
  const letters = [words[0], words.length > 1 ? words[words.length - 1] : '']
    .map((word) => Array.from(word)[0] ?? '')
    .join('');
  return letters.toLocaleUpperCase();
}

export type WeeklyGoalProgress = {
  done: number;
  goal: number;
  remaining: number;
  reached: boolean;
};

export function weeklyGoalProgress(sessionsThisWeek: number, goal: number): WeeklyGoalProgress {
  const remaining = Math.max(0, goal - sessionsThisWeek);
  return { done: sessionsThisWeek, goal, remaining, reached: remaining === 0 };
}
