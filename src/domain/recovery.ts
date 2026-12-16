import type { MuscleGroup } from './exercise';
import type { IsoDateTime } from './ids';
import type { Rpe } from './rpe';

/**
 * Recovery estimate per muscle group, built only from logged workouts.
 * It's a simple, explainable model, not a medical measure:
 *
 * - Every completed working set of a weight × reps exercise adds fatigue to the exercise's
 *   primary muscle group. Warm-ups don't count, and neither does cardio: it's logged by time,
 *   has no load to compare and doesn't belong to one muscle group.
 * - A set adds `fatiguePerSet` points, times an effort factor from its RPE (harder sets count more).
 * - That fatigue fades exponentially. Its half-life is a quarter of the group's recovery time,
 *   so after the full recovery time only 1/16 (about 6%) of it is left.
 * - Recovery % = 100 − fatigue, with fatigue capped at 100.
 */

/** Hours a muscle group needs to recover from a hard session. Large groups need longer. */
export const recoveryHoursByMuscleGroup: Record<Exclude<MuscleGroup, 'cardio'>, number> = {
  quads: 72,
  hamstrings: 72,
  glutes: 72,
  back: 72,
  chest: 60,
  shoulders: 48,
  biceps: 48,
  triceps: 48,
  calves: 48,
  core: 48,
};

/** Fatigue points one working set adds at RPE 7–7.5 (or with no RPE). Ten hard sets = 100. */
export const fatiguePerSet = 10;

/** Only workouts from the last week count: older fatigue is already below 1%. */
export const recoveryWindowDays = 7;

export type RecoveryLevel = 'optimal' | 'moderate' | 'high';

/** A completed working set, with the muscle group it trained. */
export type FatigueSet = {
  muscleGroup: MuscleGroup;
  completedAt: IsoDateTime;
  rpe: Rpe | null;
};

export type MuscleRecovery = {
  muscleGroup: Exclude<MuscleGroup, 'cardio'>;
  /** 0–100, rounded. 100 = fully recovered. */
  recoveryPercent: number;
  level: RecoveryLevel;
  lastTrainedAt: IsoDateTime;
  /** Working sets in the last week. */
  sets: number;
};

export type RecoveryTip =
  | { kind: 'restDay'; days: number }
  | { kind: 'avoid'; muscleGroup: MuscleRecovery['muscleGroup']; lastTrainedAt: IsoDateTime }
  | { kind: 'ready'; muscleGroup: MuscleRecovery['muscleGroup'] };

export type RecoveryStatus = {
  /** 0–100. Average of the trained groups, weighted by their sets; 100 if none. */
  overallPercent: number;
  level: RecoveryLevel;
  /** Groups trained in the last week, most fatigued first. */
  muscles: MuscleRecovery[];
  tips: RecoveryTip[];
};

const hourMs = 60 * 60 * 1000;
const dayMs = 24 * hourMs;

/** How much more an RPE makes a set count. No RPE counts as a normal set. */
export function effortFactor(rpe: Rpe | null): number {
  if (rpe === null) {
    return 1;
  }
  if (rpe >= 9) {
    return 1.5;
  }
  if (rpe >= 8) {
    return 1.25;
  }
  if (rpe >= 7) {
    return 1;
  }
  return 0.75;
}

/** Share of a set's fatigue still left after `elapsedHours`. 1 right after it, 1/16 at full recovery. */
export function remainingFatigue(elapsedHours: number, recoveryHours: number): number {
  const halfLife = recoveryHours / 4;
  return Math.pow(0.5, Math.max(0, elapsedHours) / halfLife);
}

export function recoveryLevel(percent: number): RecoveryLevel {
  if (percent >= 80) {
    return 'optimal';
  }
  return percent >= 50 ? 'moderate' : 'high';
}

function isTrackedGroup(group: MuscleGroup): group is MuscleRecovery['muscleGroup'] {
  return group !== 'cardio';
}

/** Recovery of each muscle group trained in the last week, most fatigued first. */
export function muscleRecovery(sets: readonly FatigueSet[], now: Date): MuscleRecovery[] {
  const windowStart = now.getTime() - recoveryWindowDays * dayMs;
  const byGroup = new Map<
    MuscleRecovery['muscleGroup'],
    { fatigue: number; sets: number; last: IsoDateTime }
  >();

  for (const set of sets) {
    const completedMs = Date.parse(set.completedAt);
    if (
      !isTrackedGroup(set.muscleGroup) ||
      completedMs < windowStart ||
      completedMs > now.getTime()
    ) {
      continue;
    }
    const elapsedHours = (now.getTime() - completedMs) / hourMs;
    const fatigue =
      fatiguePerSet *
      effortFactor(set.rpe) *
      remainingFatigue(elapsedHours, recoveryHoursByMuscleGroup[set.muscleGroup]);
    const current = byGroup.get(set.muscleGroup);
    byGroup.set(set.muscleGroup, {
      fatigue: (current?.fatigue ?? 0) + fatigue,
      sets: (current?.sets ?? 0) + 1,
      last: current && current.last > set.completedAt ? current.last : set.completedAt,
    });
  }

  return [...byGroup.entries()]
    .map(([muscleGroup, group]): MuscleRecovery => {
      const recoveryPercent = Math.round(100 - Math.min(100, group.fatigue));
      return {
        muscleGroup,
        recoveryPercent,
        level: recoveryLevel(recoveryPercent),
        lastTrainedAt: group.last,
        sets: group.sets,
      };
    })
    .sort(
      (first, second) =>
        first.recoveryPercent - second.recoveryPercent ||
        second.lastTrainedAt.localeCompare(first.lastTrainedAt),
    );
}

/** Average recovery of the trained groups, weighted by how many sets each got. */
export function overallRecovery(muscles: readonly MuscleRecovery[]): number {
  const totalSets = muscles.reduce((total, muscle) => total + muscle.sets, 0);
  if (totalSets === 0) {
    return 100;
  }
  const weighted = muscles.reduce(
    (total, muscle) => total + muscle.recoveryPercent * muscle.sets,
    0,
  );
  return Math.round(weighted / totalSets);
}

function localDayStart(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

/**
 * Days in a row with a workout, counting back from today, or from yesterday if there's
 * no workout today yet (a streak isn't broken until the day is over).
 */
export function consecutiveTrainingDays(workoutStarts: readonly IsoDateTime[], now: Date): number {
  const days = new Set(workoutStarts.map((startedAt) => localDayStart(new Date(startedAt))));
  const day = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (!days.has(day.getTime())) {
    day.setDate(day.getDate() - 1);
  }
  let count = 0;
  while (days.has(day.getTime())) {
    count++;
    day.setDate(day.getDate() - 1);
  }
  return count;
}

/** Training this many days in a row suggests an active rest day. */
export const restDayStreak = 4;
const maxTips = 3;

/**
 * Up to three tips for today, most important first: a rest day after a long streak,
 * the most fatigued group to avoid, and a recovered group that's ready to train again.
 */
export function recoveryTips(
  muscles: readonly MuscleRecovery[],
  streakDays: number,
): RecoveryTip[] {
  const tips: RecoveryTip[] = [];
  if (streakDays >= restDayStreak) {
    tips.push({ kind: 'restDay', days: streakDays });
  }
  const mostFatigued = muscles[0];
  if (mostFatigued && mostFatigued.level === 'high') {
    tips.push({
      kind: 'avoid',
      muscleGroup: mostFatigued.muscleGroup,
      lastTrainedAt: mostFatigued.lastTrainedAt,
    });
  }
  // The recovered group that has waited longest since its last workout.
  const ready = muscles
    .filter((muscle) => muscle.level === 'optimal')
    .sort((first, second) => first.lastTrainedAt.localeCompare(second.lastTrainedAt))[0];
  if (ready) {
    tips.push({ kind: 'ready', muscleGroup: ready.muscleGroup });
  }
  return tips.slice(0, maxTips);
}

export function recoveryStatus(
  sets: readonly FatigueSet[],
  workoutStarts: readonly IsoDateTime[],
  now: Date,
): RecoveryStatus {
  const muscles = muscleRecovery(sets, now);
  const overallPercent = overallRecovery(muscles);
  return {
    overallPercent,
    level: recoveryLevel(overallPercent),
    muscles,
    tips: recoveryTips(muscles, consecutiveTrainingDays(workoutStarts, now)),
  };
}
