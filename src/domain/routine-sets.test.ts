import { defaultRoutineExercise, type RoutineExerciseDraft } from './routine-rules';
import {
  addSet,
  canAddSet,
  canRemoveSet,
  maxWarmupSets,
  maxWorkingSets,
  removeSet,
} from './routine-sets';

function draft(warmupSets: number, workingSets: number): RoutineExerciseDraft {
  return { exerciseId: 'catalog-back-squat', ...defaultRoutineExercise, warmupSets, workingSets };
}

describe('addSet', () => {
  it('adds a warm-up set without touching the working sets', () => {
    expect(addSet(draft(1, 3), 'warmup')).toMatchObject({ warmupSets: 2, workingSets: 3 });
  });

  it('adds a working set without touching the warm-up sets', () => {
    expect(addSet(draft(1, 3), 'working')).toMatchObject({ warmupSets: 1, workingSets: 4 });
  });

  it('stops at the maximum', () => {
    const full = draft(maxWarmupSets, maxWorkingSets);

    expect(canAddSet(full, 'warmup')).toBe(false);
    expect(canAddSet(full, 'working')).toBe(false);
    expect(addSet(full, 'working')).toBe(full);
  });

  it('does not change the draft it receives', () => {
    const original = draft(1, 3);
    addSet(original, 'working');

    expect(original.workingSets).toBe(3);
  });
});

describe('removeSet', () => {
  it('removes a warm-up set down to zero', () => {
    expect(removeSet(draft(1, 3), 'warmup')).toMatchObject({ warmupSets: 0, workingSets: 3 });
    expect(canRemoveSet(draft(0, 3), 'warmup')).toBe(false);
  });

  it('removes a working set', () => {
    expect(removeSet(draft(1, 3), 'working')).toMatchObject({ warmupSets: 1, workingSets: 2 });
  });

  it('never removes the last working set', () => {
    const single = draft(0, 1);

    expect(canRemoveSet(single, 'working')).toBe(false);
    expect(removeSet(single, 'working')).toBe(single);
  });
});
