import {
  archiveCustomExercise,
  cleanExerciseName,
  comparableName,
  createCustomExercise,
  maxCustomExerciseNameLength,
  updateCustomExercise,
} from './custom-exercise';
import type { Exercise } from './exercise';

const existing = [
  { id: 'catalog-hammer-curl', name: 'Curl martillo' },
  { id: 'custom-1', name: 'Press Arnold' },
];
const createId = () => 'new-id';
const draft = {
  name: '  Remo   Meadows ',
  muscleGroup: 'back' as const,
  tracking: 'weightReps' as const,
};

describe('cleanExerciseName / comparableName', () => {
  it('trims and joins spaces, and compares without case or accents', () => {
    expect(cleanExerciseName('  Remo   Meadows ')).toBe('Remo Meadows');
    expect(comparableName(' Curl  MARTÍLLO')).toBe('curl martillo');
  });
});

describe('createCustomExercise', () => {
  it('creates an active custom exercise with the cleaned name', () => {
    expect(createCustomExercise(draft, existing, createId)).toEqual({
      ok: true,
      exercise: {
        id: 'new-id',
        name: { kind: 'custom', value: 'Remo Meadows' },
        primaryMuscleGroup: 'back',
        tracking: 'weightReps',
        archivedAt: null,
      },
    });
  });

  it('can be a cardio exercise logged by time', () => {
    const result = createCustomExercise(
      { name: 'Comba', muscleGroup: 'cardio', tracking: 'duration' },
      existing,
      createId,
    );
    expect(result.ok && result.exercise.tracking).toBe('duration');
  });

  it.each([
    ['   ', 'emptyName'],
    ['x'.repeat(maxCustomExerciseNameLength + 1), 'nameTooLong'],
    ['curl  MARTÍLLO', 'duplicateName'],
    ['press arnold', 'duplicateName'],
  ])('rejects %p', (name, error) => {
    expect(createCustomExercise({ ...draft, name }, existing, createId)).toEqual({
      ok: false,
      error,
    });
  });

  it('accepts a name exactly at the limit', () => {
    const name = 'x'.repeat(maxCustomExerciseNameLength);
    expect(createCustomExercise({ ...draft, name }, existing, createId).ok).toBe(true);
  });
});

describe('updateCustomExercise', () => {
  const pressArnold: Exercise = {
    id: 'custom-1',
    name: { kind: 'custom', value: 'Press Arnold' },
    primaryMuscleGroup: 'shoulders',
    tracking: 'weightReps',
    archivedAt: null,
  };

  it('renames and regroups it, and may keep its own name with other capitals', () => {
    expect(
      updateCustomExercise(pressArnold, { name: 'press arnold', muscleGroup: 'triceps' }, existing),
    ).toEqual({
      ok: true,
      exercise: {
        ...pressArnold,
        name: { kind: 'custom', value: 'press arnold' },
        primaryMuscleGroup: 'triceps',
      },
    });
  });

  it("rejects another exercise's name", () => {
    expect(
      updateCustomExercise(pressArnold, { name: 'Curl martillo', muscleGroup: 'biceps' }, existing),
    ).toEqual({ ok: false, error: 'duplicateName' });
  });

  it('refuses catalog exercises', () => {
    const catalog: Exercise = { ...pressArnold, name: { kind: 'catalog', translationKey: 'x' } };
    expect(() => updateCustomExercise(catalog, { name: 'A', muscleGroup: 'back' }, [])).toThrow();
    expect(() => archiveCustomExercise(catalog, '2026-12-16T10:00:00Z')).toThrow();
  });

  it('archives it', () => {
    expect(archiveCustomExercise(pressArnold, '2026-12-16T10:00:00Z').archivedAt).toBe(
      '2026-12-16T10:00:00Z',
    );
  });
});
