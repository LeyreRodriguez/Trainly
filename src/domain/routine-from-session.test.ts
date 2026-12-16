import type { Exercise } from './exercise';
import type { Routine } from './routine';
import { diffSessionAgainstRoutine, sessionToRoutineDraft } from './routine-from-session';
import type { SessionExercise, WorkoutSession, WorkoutSet } from './workout-session';
import { startSessionFromRoutine } from './workout-session-rules';

const now = '2026-12-15T18:00:00.000Z';

const routine: Routine = {
  id: 'routine-1',
  name: 'Pierna A',
  createdAt: now,
  updatedAt: now,
  archivedAt: null,
  exercises: [
    {
      id: 'routine-squat',
      exerciseId: 'catalog-back-squat',
      position: 0,
      warmupSets: 1,
      workingSets: 3,
      targetRepsMin: 5,
      targetRepsMax: 8,
      targetRestSeconds: 150,
      targetDurationSeconds: null,
      notes: 'Pausa abajo',
    },
    {
      id: 'routine-hip-thrust',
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

function catalogExercise(id: string): Exercise {
  return {
    id,
    name: { kind: 'catalog', translationKey: `exercises.${id}` },
    primaryMuscleGroup: 'quads',
    tracking: 'weightReps',
    equipment: null,
    archivedAt: null,
  };
}

function startSession(): WorkoutSession {
  let counter = 0;
  const exercisesById = new Map(
    ['catalog-back-squat', 'catalog-hip-thrust'].map((id) => [id, catalogExercise(id)]),
  );
  return startSessionFromRoutine(routine, exercisesById, {
    createId: () => `session-id-${++counter}`,
    now: () => now,
  });
}

function withSets(exercise: SessionExercise, kinds: WorkoutSet['kind'][]): SessionExercise {
  return {
    ...exercise,
    sets: kinds.map((kind, position) => ({
      id: `${exercise.id}-${position}`,
      position,
      kind,
      status: 'pending',
    })),
  };
}

const deadlift: SessionExercise = {
  id: 'session-deadlift',
  exerciseId: 'catalog-deadlift',
  exerciseName: { kind: 'catalog', translationKey: 'exercises.deadlift' },
  position: 2,
  targetRepsMin: 8,
  targetRepsMax: 12,
  targetRestSeconds: 90,
  tracking: 'weightReps',
  targetDurationSeconds: null,
  notes: null,
  sets: [{ id: 'deadlift-1', position: 0, kind: 'working', status: 'pending' }],
};

describe('diffSessionAgainstRoutine', () => {
  it('finds no changes in an untouched workout', () => {
    expect(diffSessionAgainstRoutine(routine, startSession())).toBeNull();
  });

  it('counts added and removed exercises', () => {
    const session = startSession();
    const changed = { ...session, exercises: [session.exercises[0], deadlift] };

    expect(diffSessionAgainstRoutine(routine, changed)).toEqual({
      addedExercises: 1,
      removedExercises: 1,
      reordered: false,
      setChanges: [],
      restChanges: [],
      notesChanges: [],
    });
  });

  it('reports set count changes per exercise', () => {
    const session = startSession();
    const [squat, hipThrust] = session.exercises;
    const changed = {
      ...session,
      exercises: [
        withSets(squat, ['working', 'working', 'working', 'working', 'working']),
        hipThrust,
      ],
    };

    expect(diffSessionAgainstRoutine(routine, changed)?.setChanges).toEqual([
      {
        exerciseId: squat.exerciseId,
        exerciseName: squat.exerciseName,
        warmupDelta: -1,
        workingDelta: 2,
      },
    ]);
  });

  it('notices a new order', () => {
    const session = startSession();
    const [squat, hipThrust] = session.exercises;
    const changed = {
      ...session,
      exercises: [
        { ...hipThrust, position: 0 },
        { ...squat, position: 1 },
      ],
    };

    expect(diffSessionAgainstRoutine(routine, changed)?.reordered).toBe(true);
  });
});

describe('rest changed during the workout', () => {
  it('is reported and saved to the routine', () => {
    const session = startSession();
    const [squat, hipThrust] = session.exercises;
    const changed = { ...session, exercises: [{ ...squat, targetRestSeconds: 180 }, hipThrust] };

    expect(diffSessionAgainstRoutine(routine, changed)?.restChanges).toEqual([
      {
        exerciseId: squat.exerciseId,
        exerciseName: squat.exerciseName,
        fromSeconds: squat.targetRestSeconds,
        toSeconds: 180,
      },
    ]);
    expect(sessionToRoutineDraft(routine, changed).exercises[0].targetRestSeconds).toBe(180);
  });
});

describe('details changed during the workout', () => {
  it('are reported and saved to the routine', () => {
    const session = startSession();
    const [squat, hipThrust] = session.exercises;
    const changed = {
      ...session,
      exercises: [{ ...squat, notes: 'Pausa de 2 s abajo' }, hipThrust],
    };

    expect(diffSessionAgainstRoutine(routine, changed)?.notesChanges).toEqual([
      { exerciseId: squat.exerciseId, exerciseName: squat.exerciseName },
    ]);
    expect(sessionToRoutineDraft(routine, changed).exercises[0].notes).toBe('Pausa de 2 s abajo');
  });
});

describe('sessionToRoutineDraft', () => {
  it('keeps ids, targets and details of kept exercises and adds the new ones', () => {
    const session = startSession();
    const [squat] = session.exercises;
    const changed = {
      ...session,
      exercises: [withSets(squat, ['warmup', 'working', 'working']), deadlift],
    };

    expect(sessionToRoutineDraft(routine, changed)).toEqual({
      name: 'Pierna A',
      exercises: [
        {
          id: 'routine-squat',
          exerciseId: 'catalog-back-squat',
          warmupSets: 1,
          workingSets: 2,
          targetRepsMin: 5,
          targetRepsMax: 8,
          targetRestSeconds: 150,
          targetDurationSeconds: null,
          notes: 'Pausa abajo',
        },
        {
          exerciseId: 'catalog-deadlift',
          warmupSets: 0,
          workingSets: 1,
          targetRepsMin: 8,
          targetRepsMax: 12,
          targetRestSeconds: 90,
          targetDurationSeconds: null,
          notes: '',
        },
      ],
    });
  });
});

describe('a routine with the same exercise twice', () => {
  const twice: Routine = {
    ...routine,
    exercises: [
      routine.exercises[0],
      routine.exercises[1],
      {
        ...routine.exercises[0],
        id: 'routine-squat-2',
        position: 2,
        targetRepsMin: 12,
        targetRepsMax: 15,
        notes: null,
      },
    ],
  };
  function startTwice(): WorkoutSession {
    let counter = 0;
    const exercisesById = new Map(
      ['catalog-back-squat', 'catalog-hip-thrust'].map((id) => [id, catalogExercise(id)]),
    );
    return startSessionFromRoutine(twice, exercisesById, {
      createId: () => `twice-id-${++counter}`,
      now: () => now,
    });
  }

  it('starts both, and an untouched workout has no changes', () => {
    const session = startTwice();
    expect(session.exercises.map((exercise) => exercise.targetRepsMin)).toEqual([5, 10, 12]);
    expect(diffSessionAgainstRoutine(twice, session)).toBeNull();
  });

  it('keeps each occurrence with its own id and targets when saved back', () => {
    const draft = sessionToRoutineDraft(twice, startTwice());
    expect(draft.exercises.map((exercise) => [exercise.id, exercise.targetRepsMin])).toEqual([
      ['routine-squat', 5],
      ['routine-hip-thrust', 10],
      ['routine-squat-2', 12],
    ]);
  });

  it('notices when one of them is removed', () => {
    const session = startTwice();
    const changed = { ...session, exercises: session.exercises.slice(0, 2) };
    expect(diffSessionAgainstRoutine(twice, changed)?.removedExercises).toBe(1);
  });
});
