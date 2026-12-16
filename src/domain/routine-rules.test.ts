import type { Routine } from './routine';
import {
  createRoutine,
  defaultRoutineExercise,
  maxExerciseNotesLength,
  newExerciseDraft,
  routineToDraft,
  updateRoutine,
  type RoutineDraft,
} from './routine-rules';

const now = '2026-12-11T18:00:00.000Z';
const later = '2026-12-14T09:30:00.000Z';

function createDependencies(at = now) {
  let counter = 0;
  return { createId: () => `id-${++counter}`, now: () => at };
}

const validDraft: RoutineDraft = {
  name: '  Pierna A  ',
  exercises: [{ exerciseId: 'catalog-back-squat', ...defaultRoutineExercise }],
};

function draftWithNotes(notes: string): RoutineDraft {
  return {
    ...validDraft,
    exercises: [{ exerciseId: 'catalog-back-squat', ...defaultRoutineExercise, notes }],
  };
}

/** A saved routine with squat (position 0) and hip thrust (position 1). */
const savedRoutine: Routine = {
  id: 'routine-1',
  name: 'Pierna A',
  createdAt: now,
  updatedAt: now,
  archivedAt: null,
  exercises: [
    {
      id: 'routine-exercise-squat',
      exerciseId: 'catalog-back-squat',
      position: 0,
      warmupSets: 2,
      workingSets: 3,
      targetRepsMin: 6,
      targetRepsMax: 8,
      targetRestSeconds: 150,
      targetDurationSeconds: null,
      notes: 'Superserie: 2 con un peso, 2 con el siguiente y 2 con tu máximo',
    },
    {
      id: 'routine-exercise-hip-thrust',
      exerciseId: 'catalog-hip-thrust',
      position: 1,
      warmupSets: 0,
      workingSets: 3,
      targetRepsMin: 10,
      targetRepsMax: 12,
      targetRestSeconds: 90,
      targetDurationSeconds: null,
      notes: null,
    },
  ],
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

  it('saves trimmed exercise notes', () => {
    const result = createRoutine(draftWithNotes('  Superserie con fondos  '), createDependencies());

    expect(result.ok && result.routine.exercises[0].notes).toBe('Superserie con fondos');
  });

  it('saves blank exercise notes as null', () => {
    const result = createRoutine(draftWithNotes('   '), createDependencies());

    expect(result.ok && result.routine.exercises[0].notes).toBeNull();
  });

  it('accepts notes of exactly the maximum length', () => {
    const result = createRoutine(
      draftWithNotes('a'.repeat(maxExerciseNotesLength)),
      createDependencies(),
    );

    expect(result.ok).toBe(true);
  });

  it('rejects notes longer than the maximum length', () => {
    expect(
      createRoutine(draftWithNotes('a'.repeat(maxExerciseNotesLength + 1)), createDependencies()),
    ).toEqual({ ok: false, error: 'notesTooLong' });
  });
});

describe('routineToDraft', () => {
  it('orders the exercises by position and keeps their ids', () => {
    const shuffled: Routine = {
      ...savedRoutine,
      exercises: [savedRoutine.exercises[1], savedRoutine.exercises[0]],
    };

    expect(routineToDraft(shuffled).exercises.map((exercise) => exercise.id)).toEqual([
      'routine-exercise-squat',
      'routine-exercise-hip-thrust',
    ]);
  });

  it('turns missing notes into an empty text for the editor', () => {
    expect(routineToDraft(savedRoutine).exercises[1].notes).toBe('');
  });
});

describe('updateRoutine', () => {
  it('keeps the routine as it was when nothing changes, except the update date', () => {
    const result = updateRoutine(
      savedRoutine,
      routineToDraft(savedRoutine),
      createDependencies(later),
    );

    expect(result).toEqual({ ok: true, routine: { ...savedRoutine, updatedAt: later } });
  });

  it('keeps the id and creation date, and saves the new name', () => {
    const draft = { ...routineToDraft(savedRoutine), name: '  Pierna B  ' };
    const result = updateRoutine(savedRoutine, draft, createDependencies(later));

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.routine.id).toBe('routine-1');
      expect(result.routine.createdAt).toBe(now);
      expect(result.routine.updatedAt).toBe(later);
      expect(result.routine.name).toBe('Pierna B');
    }
  });

  it('gives a new id to added exercises and keeps the ids of existing ones', () => {
    const draft = routineToDraft(savedRoutine);
    draft.exercises.push({ exerciseId: 'catalog-deadlift', ...defaultRoutineExercise });

    const result = updateRoutine(savedRoutine, draft, createDependencies(later));

    expect(result.ok && result.routine.exercises.map((exercise) => exercise.id)).toEqual([
      'routine-exercise-squat',
      'routine-exercise-hip-thrust',
      'id-1',
    ]);
  });

  it('drops removed exercises', () => {
    const draft = routineToDraft(savedRoutine);
    draft.exercises.splice(0, 1);

    const result = updateRoutine(savedRoutine, draft, createDependencies(later));

    expect(result.ok && result.routine.exercises.map((exercise) => exercise.exerciseId)).toEqual([
      'catalog-hip-thrust',
    ]);
  });

  it('recalculates positions from the draft order', () => {
    const draft = routineToDraft(savedRoutine);
    draft.exercises.reverse();

    const result = updateRoutine(savedRoutine, draft, createDependencies(later));

    expect(
      result.ok &&
        result.routine.exercises.map((exercise) => [exercise.exerciseId, exercise.position]),
    ).toEqual([
      ['catalog-hip-thrust', 0],
      ['catalog-back-squat', 1],
    ]);
  });

  it('gives a new id to an exercise whose id belongs to another routine', () => {
    const draft = routineToDraft(savedRoutine);
    draft.exercises[0] = { ...draft.exercises[0], id: 'exercise-from-another-routine' };

    const result = updateRoutine(savedRoutine, draft, createDependencies(later));

    expect(result.ok && result.routine.exercises[0].id).toBe('id-1');
  });

  it('saves changed sets and normalized notes', () => {
    const draft = routineToDraft(savedRoutine);
    draft.exercises[1] = {
      ...draft.exercises[1],
      warmupSets: 1,
      workingSets: 4,
      notes: '  Lento  ',
    };

    const result = updateRoutine(savedRoutine, draft, createDependencies(later));

    expect(result.ok && result.routine.exercises[1]).toMatchObject({
      warmupSets: 1,
      workingSets: 4,
      notes: 'Lento',
    });
  });

  it('uses the same validation as creating a routine', () => {
    const draft = routineToDraft(savedRoutine);

    expect(updateRoutine(savedRoutine, { ...draft, name: ' ' }, createDependencies())).toEqual({
      ok: false,
      error: 'emptyName',
    });
    expect(updateRoutine(savedRoutine, { ...draft, exercises: [] }, createDependencies())).toEqual({
      ok: false,
      error: 'noExercises',
    });
  });

  it('does not change the routine it receives', () => {
    const before = structuredClone(savedRoutine);
    updateRoutine(
      savedRoutine,
      { ...routineToDraft(savedRoutine), name: 'Otra' },
      createDependencies(),
    );

    expect(savedRoutine).toEqual(before);
  });
});

describe('cardio (duration) exercises', () => {
  const treadmill = {
    id: 'catalog-incline-treadmill-walk',
    name: { kind: 'catalog' as const, translationKey: 'exercises.inclineTreadmillWalk' },
    primaryMuscleGroup: 'cardio' as const,
    tracking: 'duration' as const,
    equipment: null,
    archivedAt: null,
  };

  function cardioDraft(changes: object = {}): RoutineDraft {
    return { name: 'Cardio', exercises: [{ ...newExerciseDraft(treadmill), ...changes }] };
  }

  it('starts with one 20-minute set and no warm-ups', () => {
    expect(newExerciseDraft(treadmill)).toMatchObject({
      exerciseId: treadmill.id,
      warmupSets: 0,
      workingSets: 1,
      targetDurationSeconds: 1200,
    });
  });

  it('starts a weight exercise with no duration', () => {
    const squat = { ...treadmill, id: 'squat', tracking: 'weightReps' as const };
    expect(newExerciseDraft(squat).targetDurationSeconds).toBeNull();
  });

  it('keeps the planned duration when saving', () => {
    const result = createRoutine(
      cardioDraft({ targetDurationSeconds: 27 * 60 }),
      createDependencies(),
    );
    expect(result.ok && result.routine.exercises[0].targetDurationSeconds).toBe(1620);
  });

  it.each([
    ['under a minute', { targetDurationSeconds: 30 }],
    ['over 3 hours', { targetDurationSeconds: 181 * 60 }],
    ['not whole seconds', { targetDurationSeconds: 90.5 }],
    ['with warm-up sets', { warmupSets: 1 }],
  ])('rejects a duration %s', (_, changes) => {
    expect(createRoutine(cardioDraft(changes), createDependencies())).toEqual({
      ok: false,
      error: 'invalidDuration',
    });
  });
});

describe('the same exercise more than once', () => {
  it('is allowed in a routine, each with its own targets', () => {
    const squat = savedRoutine.exercises[0];
    const result = updateRoutine(
      savedRoutine,
      {
        ...routineToDraft(savedRoutine),
        exercises: [
          ...routineToDraft(savedRoutine).exercises,
          {
            ...routineToDraft(savedRoutine).exercises[0],
            id: 'temporary',
            targetRepsMin: 12,
            targetRepsMax: 15,
          },
        ],
      },
      createDependencies(later),
    );

    expect(result.ok).toBe(true);
    if (result.ok) {
      const squats = result.routine.exercises.filter(
        (exercise) => exercise.exerciseId === squat.exerciseId,
      );
      expect(squats.map((exercise) => [exercise.position, exercise.targetRepsMin])).toEqual([
        [0, 6],
        [2, 12],
      ]);
      // The original keeps its id; the copy's temporary id is replaced by a real one.
      expect(squats[0].id).toBe(squat.id);
      expect(squats[1].id).not.toBe('temporary');
      expect(squats[1].id).not.toBe(squat.id);
    }
  });
});
