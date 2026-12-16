import type { Exercise } from './exercise';
import type { Routine } from './routine';
import { isDurationSet, isWeightSet, type WorkoutSet } from './workout-session';
import {
  completeDurationSet,
  completeSet,
  discardSession,
  finishSession,
  recordRest,
  replaceSet,
  startSessionFromRoutine,
} from './workout-session-rules';

const now = '2026-12-11T18:00:00.000Z';

function createSequentialIds(): () => string {
  let counter = 0;
  return () => `id-${++counter}`;
}

const squat: Exercise = {
  id: 'squat',
  name: { kind: 'catalog', translationKey: 'exercises.squat' },
  primaryMuscleGroup: 'quads',
  tracking: 'weightReps',
  equipment: null,
  archivedAt: null,
};

const legDay: Routine = {
  id: 'routine-1',
  name: 'Pierna A',
  createdAt: now,
  updatedAt: now,
  archivedAt: null,
  exercises: [
    {
      id: 'routine-exercise-1',
      exerciseId: 'squat',
      position: 0,
      warmupSets: 2,
      workingSets: 3,
      targetRepsMin: 6,
      targetRepsMax: 8,
      targetRestSeconds: 150,
      targetDurationSeconds: null,
      notes: 'Superserie: 2 con un peso, 2 con el siguiente y 2 con tu máximo',
    },
  ],
};

const dependencies = { createId: createSequentialIds(), now: () => now };

describe('startSessionFromRoutine', () => {
  it('creates warm-up sets first, then working sets, all pending', () => {
    const session = startSessionFromRoutine(legDay, new Map([[squat.id, squat]]), dependencies);

    expect(session.status).toBe('inProgress');
    expect(session.routineName).toBe('Pierna A');
    const sets = session.exercises[0].sets;
    expect(sets.map((set) => set.kind)).toEqual([
      'warmup',
      'warmup',
      'working',
      'working',
      'working',
    ]);
    expect(sets.every((set) => set.status === 'pending')).toBe(true);
  });

  it('throws when an exercise of the routine does not exist', () => {
    expect(() => startSessionFromRoutine(legDay, new Map(), dependencies)).toThrow();
  });

  it('copies the exercise notes into the session', () => {
    const session = startSessionFromRoutine(legDay, new Map([[squat.id, squat]]), dependencies);

    expect(session.exercises[0].notes).toBe(
      'Superserie: 2 con un peso, 2 con el siguiente y 2 con tu máximo',
    );
  });
});

describe('completeSet', () => {
  const pendingSet: WorkoutSet = { id: 'set-1', position: 0, kind: 'working', status: 'pending' };

  it('completes a valid set', () => {
    const result = completeSet(pendingSet, { weightKg: 60, reps: 8, rpe: 8 }, now);

    expect(result).toEqual({
      ok: true,
      set: {
        ...pendingSet,
        status: 'completed',
        weightKg: 60,
        reps: 8,
        rpe: 8,
        completedAt: now,
        restSeconds: null,
      },
    });
  });

  it.each([
    [{ weightKg: -5, reps: 8, rpe: null }, 'invalidWeight'],
    [{ weightKg: 60, reps: 0, rpe: null }, 'invalidReps'],
    [{ weightKg: 60, reps: 8, rpe: 5 }, 'invalidRpe'],
  ])('rejects %o with %s', (input, error) => {
    expect(completeSet(pendingSet, input, now)).toEqual({ ok: false, error });
  });
});

describe('finishSession', () => {
  it('cannot finish a session twice', () => {
    const session = startSessionFromRoutine(legDay, new Map([[squat.id, squat]]), dependencies);
    const finished = finishSession(session, now);

    expect(finished.status).toBe('completed');
    expect(() => finishSession(finished, now)).toThrow();
  });
});

describe('discardSession', () => {
  it('discards an in-progress session once', () => {
    const session = startSessionFromRoutine(legDay, new Map([[squat.id, squat]]), dependencies);
    const discarded = discardSession(session, now);

    expect(discarded).toMatchObject({ status: 'discarded', discardedAt: now });
    expect(() => discardSession(discarded, now)).toThrow();
    expect(() => discardSession(finishSession(session, now), now)).toThrow();
  });
});

describe('replaceSet', () => {
  it('replaces only the target set without mutating the original session', () => {
    const session = startSessionFromRoutine(legDay, new Map([[squat.id, squat]]), dependencies);
    const exercise = session.exercises[0];
    const target = exercise.sets[2];
    const result = completeSet(target, { weightKg: 100, reps: 5, rpe: 8 }, now);
    if (!result.ok) {
      throw new Error('Expected a valid set');
    }

    const updated = replaceSet(session, exercise.id, result.set);

    expect(updated.exercises[0].sets[2]).toEqual(result.set);
    expect(updated.exercises[0].sets[1]).toBe(exercise.sets[1]);
    expect(session.exercises[0].sets[2].status).toBe('pending');
  });
});
describe('recordRest', () => {
  it('stores the rounded rest time on a completed set', () => {
    const pendingSet: WorkoutSet = { id: 'set-1', position: 0, kind: 'working', status: 'pending' };
    const result = completeSet(pendingSet, { weightKg: 60, reps: 8, rpe: null }, now);
    if (!result.ok) {
      throw new Error('Expected a valid set');
    }
    expect(recordRest(result.set, 92.6)).toMatchObject({ restSeconds: 93 });
  });

  it('throws for a pending set', () => {
    const pendingSet: WorkoutSet = { id: 'set-1', position: 0, kind: 'working', status: 'pending' };
    expect(() => recordRest(pendingSet, 90)).toThrow();
  });
});

describe('cardio (duration) sets', () => {
  const pending: WorkoutSet = { id: 'set-1', position: 0, kind: 'working', status: 'pending' };

  it('logs the minutes as seconds, with no weight or reps', () => {
    const result = completeDurationSet(pending, 27, now);

    expect(result).toEqual({
      ok: true,
      set: {
        id: 'set-1',
        position: 0,
        kind: 'working',
        status: 'completed',
        durationSeconds: 1620,
        completedAt: now,
        restSeconds: null,
      },
    });
    expect(result.ok && isDurationSet(result.set)).toBe(true);
    expect(result.ok && isWeightSet(result.set)).toBe(false);
  });

  it.each([0, -5, 2.5, 601, Number.NaN])('rejects %p minutes', (minutes) => {
    expect(completeDurationSet(pending, minutes, now)).toEqual({
      ok: false,
      error: 'invalidDuration',
    });
  });

  it('copies how the exercise is logged and its planned time into the session', () => {
    const treadmill: Exercise = {
      ...squat,
      id: 'treadmill',
      primaryMuscleGroup: 'cardio',
      tracking: 'duration',
    };
    const cardioDay: Routine = {
      ...legDay,
      exercises: [
        {
          ...legDay.exercises[0],
          exerciseId: 'treadmill',
          warmupSets: 0,
          workingSets: 1,
          targetDurationSeconds: 1620,
        },
      ],
    };
    const session = startSessionFromRoutine(
      cardioDay,
      new Map([[treadmill.id, treadmill]]),
      dependencies,
    );

    expect(session.exercises[0]).toMatchObject({
      tracking: 'duration',
      targetDurationSeconds: 1620,
    });
    expect(session.exercises[0].sets).toHaveLength(1);
  });
});
