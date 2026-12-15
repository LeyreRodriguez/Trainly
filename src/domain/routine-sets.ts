import type { RoutineExerciseDraft } from './routine-rules';
import type { SetKind } from './workout-session';

export const maxWorkingSets = 10;
export const maxWarmupSets = 5;

const countKey = {
  warmup: 'warmupSets',
  working: 'workingSets',
} as const satisfies Record<SetKind, keyof RoutineExerciseDraft>;

const maxCount: Record<SetKind, number> = { warmup: maxWarmupSets, working: maxWorkingSets };

/** An exercise always keeps at least one working set; warm-ups are optional. */
const minCount: Record<SetKind, number> = { warmup: 0, working: 1 };

export function canAddSet(draft: RoutineExerciseDraft, kind: SetKind): boolean {
  return draft[countKey[kind]] < maxCount[kind];
}

export function canRemoveSet(draft: RoutineExerciseDraft, kind: SetKind): boolean {
  return draft[countKey[kind]] > minCount[kind];
}

/** Adds one set of that kind. Returns the same draft when the limit is reached. */
export function addSet(draft: RoutineExerciseDraft, kind: SetKind): RoutineExerciseDraft {
  if (!canAddSet(draft, kind)) {
    return draft;
  }
  const key = countKey[kind];
  return { ...draft, [key]: draft[key] + 1 };
}

/** Removes one set of that kind. Returns the same draft when it can't go lower. */
export function removeSet(draft: RoutineExerciseDraft, kind: SetKind): RoutineExerciseDraft {
  if (!canRemoveSet(draft, kind)) {
    return draft;
  }
  const key = countKey[kind];
  return { ...draft, [key]: draft[key] - 1 };
}
