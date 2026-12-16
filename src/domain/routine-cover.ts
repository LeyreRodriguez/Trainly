import type { MuscleGroup } from './exercise';

export type RoutineCover = 'chest' | 'back' | 'legs' | 'fullBody';

/** Which cover each muscle group points to. Core and cardio count as exercises but vote for none. */
const coverByMuscleGroup: Record<MuscleGroup, Exclude<RoutineCover, 'fullBody'> | null> = {
  chest: 'chest',
  shoulders: 'chest',
  triceps: 'chest',
  back: 'back',
  biceps: 'back',
  quads: 'legs',
  hamstrings: 'legs',
  glutes: 'legs',
  calves: 'legs',
  core: null,
  cardio: null,
};

/**
 * Picks a cover from the muscle groups of a routine's exercises: the category with the
 * most exercises, if it has more than half of them. Ties, mixes and empty routines are full body.
 */
export function pickRoutineCover(muscleGroups: readonly MuscleGroup[]): RoutineCover {
  const counts = new Map<RoutineCover, number>();
  for (const group of muscleGroups) {
    const cover = coverByMuscleGroup[group];
    if (cover) {
      counts.set(cover, (counts.get(cover) ?? 0) + 1);
    }
  }
  const ranked = [...counts.entries()].sort(([, a], [, b]) => b - a);
  const [winner, second] = ranked;
  if (!winner || winner[1] * 2 <= muscleGroups.length || (second && second[1] === winner[1])) {
    return 'fullBody';
  }
  return winner[0];
}
