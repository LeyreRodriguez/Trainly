import type { Exercise } from './exercise';
import {
  addSessionExercise,
  addSessionSet,
  canAddSessionSet,
  moveSessionExercise,
  setSessionExerciseNotes,
  setSessionExerciseRest,
  removeSessionExercise,
  removeSessionSet,
} from './session-editing';
import type { SessionExercise, WorkoutSession, WorkoutSet } from './workout-session';

function createSequentialIds(): () => string {
  let counter = 0;
  return () => `new-${++counter}`;
}

function pending(id: string, kind: WorkoutSet['kind'], position: number): WorkoutSet {
  return { id, position, kind, status: 'pending' };
}

const loggedWorkingSet: WorkoutSet = {
  id: 'squat-w1',
  position: 1,
  kind: 'working',
  status: 'completed',
  weightKg: 100,
  reps: 5,
  rpe: 8,
  completedAt: '2026-12-15T18:10:00.000Z',
  restSeconds: null,
};

const squat: SessionExercise = {
  id: 'session-squat',
  exerciseId: 'catalog-back-squat',
  exerciseName: { kind: 'catalog', translationKey: 'exercises.backSquat' },
  position: 0,
  targetRepsMin: 5,
  targetRepsMax: 8,
  targetRestSeconds: 150,
  tracking: 'weightReps',
  targetDurationSeconds: null,
  notes: null,
  sets: [pending('squat-c1', 'warmup', 0), loggedWorkingSet, pending('squat-w2', 'working', 2)],
};

const hipThrust: SessionExercise = {
  ...squat,
  id: 'session-hip-thrust',
  exerciseId: 'catalog-hip-thrust',
  position: 1,
  sets: [pending('hip-w1', 'working', 0)],
};

const session: WorkoutSession = {
  id: 'session-1',
  routineId: 'routine-1',
  routineName: 'Pierna A',
  status: 'inProgress',
  startedAt: '2026-12-15T18:00:00.000Z',
  exercises: [squat, hipThrust],
};

function setsOf(result: WorkoutSession, index = 0): [string, string, number][] {
  return result.exercises[index].sets.map((set) => [set.id, set.kind, set.position]);
}

describe('addSessionSet', () => {
  it('adds a working set at the end', () => {
    const result = addSessionSet(session, 'session-squat', 'working', createSequentialIds());

    expect(setsOf(result)).toEqual([
      ['squat-c1', 'warmup', 0],
      ['squat-w1', 'working', 1],
      ['squat-w2', 'working', 2],
      ['new-1', 'working', 3],
    ]);
    expect(result.exercises[0].sets[3].status).toBe('pending');
  });

  it('adds a warm-up after the other warm-ups, before the working sets', () => {
    const result = addSessionSet(session, 'session-squat', 'warmup', createSequentialIds());

    expect(setsOf(result)).toEqual([
      ['squat-c1', 'warmup', 0],
      ['new-1', 'warmup', 1],
      ['squat-w1', 'working', 2],
      ['squat-w2', 'working', 3],
    ]);
  });

  it('stops at the same limit as the routine editor', () => {
    const createId = createSequentialIds();
    let result: WorkoutSession = session;
    for (let index = 0; index < 12; index++) {
      result = addSessionSet(result, 'session-hip-thrust', 'working', createId);
    }

    expect(result.exercises[1].sets).toHaveLength(10);
  });

  it('leaves the other exercises alone', () => {
    const result = addSessionSet(session, 'session-squat', 'working', createSequentialIds());

    expect(result.exercises[1]).toBe(hipThrust);
  });
});

describe('removeSessionSet', () => {
  it('removes a pending set and renumbers the rest', () => {
    const result = removeSessionSet(session, 'session-squat', 'squat-c1');

    expect(result.ok && setsOf(result.session)).toEqual([
      ['squat-w1', 'working', 0],
      ['squat-w2', 'working', 1],
    ]);
  });

  it('never removes a logged set', () => {
    expect(removeSessionSet(session, 'session-squat', 'squat-w1')).toEqual({
      ok: false,
      error: 'setCompleted',
    });
  });

  it('keeps at least one working set', () => {
    expect(removeSessionSet(session, 'session-hip-thrust', 'hip-w1')).toEqual({
      ok: false,
      error: 'lastWorkingSet',
    });
  });

  it('reports a set that does not exist', () => {
    expect(removeSessionSet(session, 'session-squat', 'missing')).toEqual({
      ok: false,
      error: 'notFound',
    });
  });
});

describe('addSessionExercise', () => {
  const deadlift: Exercise = {
    id: 'catalog-deadlift',
    name: { kind: 'catalog', translationKey: 'exercises.deadlift' },
    primaryMuscleGroup: 'hamstrings',
    tracking: 'weightReps',
    equipment: null,
    archivedAt: null,
  };

  it('adds the exercise at the end with default pending sets', () => {
    const result = addSessionExercise(session, deadlift, createSequentialIds());
    const added = result.exercises[2];

    expect(added).toMatchObject({
      exerciseId: 'catalog-deadlift',
      exerciseName: deadlift.name,
      position: 2,
      targetRepsMin: 8,
      targetRepsMax: 12,
      targetRestSeconds: 90,
      tracking: 'weightReps',
      targetDurationSeconds: null,
      notes: null,
    });
    expect(added.sets.map((set) => [set.kind, set.status])).toEqual([
      ['warmup', 'pending'],
      ['working', 'pending'],
      ['working', 'pending'],
      ['working', 'pending'],
    ]);
  });
});

describe('removeSessionExercise', () => {
  it('removes an exercise without logged sets and renumbers the rest', () => {
    const reordered: WorkoutSession = {
      ...session,
      exercises: [hipThrust, { ...squat, position: 1, sets: [pending('s', 'working', 0)] }],
    };
    const result = removeSessionExercise(reordered, 'session-hip-thrust');

    expect(
      result.ok && result.session.exercises.map((exercise) => [exercise.id, exercise.position]),
    ).toEqual([['session-squat', 0]]);
  });

  it('refuses to remove an exercise with logged sets', () => {
    expect(removeSessionExercise(session, 'session-squat')).toEqual({
      ok: false,
      error: 'exerciseHasCompletedSets',
    });
  });

  it('keeps at least one exercise', () => {
    const single: WorkoutSession = { ...session, exercises: [hipThrust] };

    expect(removeSessionExercise(single, 'session-hip-thrust')).toEqual({
      ok: false,
      error: 'lastExercise',
    });
  });
});

describe("cardio exercises in today's workout", () => {
  const bike: Exercise = {
    id: 'catalog-stationary-bike',
    name: { kind: 'catalog', translationKey: 'exercises.stationaryBike' },
    primaryMuscleGroup: 'cardio',
    tracking: 'duration',
    equipment: null,
    archivedAt: null,
  };

  it('adds a cardio exercise with one 20-minute set and no warm-ups', () => {
    const added = addSessionExercise(session, bike, createSequentialIds()).exercises[2];

    expect(added).toMatchObject({ tracking: 'duration', targetDurationSeconds: 1200 });
    expect(added.sets.map((set) => set.kind)).toEqual(['working']);
    expect(canAddSessionSet(added, 'warmup')).toBe(false);
    expect(canAddSessionSet(added, 'working')).toBe(true);
  });
});

describe('moveSessionExercise', () => {
  it('swaps the exercise with its neighbour and renumbers positions', () => {
    const [first, second] = session.exercises;
    const result = moveSessionExercise(session, second.id, -1);

    expect(
      result.ok && result.session.exercises.map((exercise) => [exercise.id, exercise.position]),
    ).toEqual([
      [second.id, 0],
      [first.id, 1],
    ]);
    expect(result.ok && result.session.exercises[0].sets).toBe(second.sets);
  });

  it('cannot move the first one up, the last one down or an unknown one', () => {
    const [first, second] = session.exercises;
    expect(moveSessionExercise(session, first.id, -1)).toEqual({ ok: false, error: 'notFound' });
    expect(moveSessionExercise(session, second.id, 1)).toEqual({ ok: false, error: 'notFound' });
    expect(moveSessionExercise(session, 'missing', 1)).toEqual({ ok: false, error: 'notFound' });
  });
});

describe('setSessionExerciseRest', () => {
  it('changes the rest of one exercise only', () => {
    const [first, second] = session.exercises;
    const result = setSessionExerciseRest(session, first.id, 120);

    expect(result.ok && result.session.exercises[0].targetRestSeconds).toBe(120);
    expect(result.ok && result.session.exercises[1]).toBe(second);
  });

  it.each([-15, 601, 12.5])('rejects %p seconds', (seconds) => {
    expect(setSessionExerciseRest(session, session.exercises[0].id, seconds)).toEqual({
      ok: false,
      error: 'invalidRest',
    });
  });

  it('accepts no rest and reports unknown exercises', () => {
    expect(setSessionExerciseRest(session, session.exercises[0].id, 0).ok).toBe(true);
    expect(setSessionExerciseRest(session, 'missing', 60)).toEqual({
      ok: false,
      error: 'notFound',
    });
  });
});

describe('setSessionExerciseNotes', () => {
  it('trims the details of one exercise and clears empty ones', () => {
    const [first] = session.exercises;
    const changed = setSessionExerciseNotes(session, first.id, '  Superserie con fondos  ');
    expect(changed.ok && changed.session.exercises[0].notes).toBe('Superserie con fondos');

    const cleared = setSessionExerciseNotes(session, first.id, '   ');
    expect(cleared.ok && cleared.session.exercises[0].notes).toBeNull();
  });

  it('accepts 500 characters and rejects more', () => {
    const id = session.exercises[0].id;
    expect(setSessionExerciseNotes(session, id, 'x'.repeat(500)).ok).toBe(true);
    expect(setSessionExerciseNotes(session, id, 'x'.repeat(501))).toEqual({
      ok: false,
      error: 'notesTooLong',
    });
  });

  it('reports unknown exercises', () => {
    expect(setSessionExerciseNotes(session, 'missing', 'x')).toEqual({
      ok: false,
      error: 'notFound',
    });
  });
});
