import { createRoutine, defaultRoutineExercise, type RoutineDraft } from './routine-rules';

const now = '2026-12-11T18:00:00.000Z';

function createDependencies() {
  let counter = 0;
  return { createId: () => `id-${++counter}`, now: () => now };
}

const validDraft: RoutineDraft = {
  name: '  Pierna A  ',
  exercises: [{ exerciseId: 'catalog-back-squat', ...defaultRoutineExercise }],
};

describe('createRoutine', () => {
  it('creates a routine with trimmed name and ordered exercises', () => {
    const result = createRoutine(validDraft, createDependencies());

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.routine.name).toBe('Pierna A');
      expect(result.routine.exercises[0].position).toBe(0);
      expect(result.routine.createdAt).toBe(now);
    }
  });

  it('rejects an empty name', () => {
    expect(createRoutine({ ...validDraft, name: '   ' }, createDependencies())).toEqual({
      ok: false,
      error: 'emptyName',
    });
  });

  it('rejects a routine without exercises', () => {
    expect(createRoutine({ ...validDraft, exercises: [] }, createDependencies())).toEqual({
      ok: false,
      error: 'noExercises',
    });
  });

  it('rejects a rep range where max is lower than min', () => {
    const draft: RoutineDraft = {
      ...validDraft,
      exercises: [
        {
          exerciseId: 'catalog-back-squat',
          ...defaultRoutineExercise,
          targetRepsMin: 10,
          targetRepsMax: 6,
        },
      ],
    };
    expect(createRoutine(draft, createDependencies())).toEqual({ ok: false, error: 'invalidReps' });
  });
});
