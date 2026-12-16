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
      { exerciseName: squat.exerciseName, warmupDelta: -1, workingDelta: 2 },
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
