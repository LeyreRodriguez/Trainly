import type { SessionExercise, WorkoutSession, WorkoutSet } from '@/domain/workout-session';

import { exerciseCompletion, firstUnfinishedIndex, nextUnfinishedIndex } from './workout-progress';

const done: WorkoutSet = {
  id: 'done',
  position: 0,
  kind: 'working',
  status: 'completed',
  weightKg: 50,
  reps: 10,
  rpe: null,
  completedAt: '2026-12-16T10:00:00.000Z',
  restSeconds: null,
};
const pending: WorkoutSet = { id: 'pending', position: 1, kind: 'working', status: 'pending' };
const warmup: WorkoutSet = { id: 'warmup', position: 0, kind: 'warmup', status: 'pending' };

function exercise(id: string, sets: WorkoutSet[]): SessionExercise {
  return {
    id,
    exerciseId: id,
    exerciseName: { kind: 'custom', value: id },
    position: 0,
    targetRepsMin: 8,
    targetRepsMax: 12,
    targetRestSeconds: 90,
    tracking: 'weightReps',
    targetDurationSeconds: null,
    notes: null,
    sets,
  };
}

function session(exercises: SessionExercise[]): WorkoutSession {
  return {
    id: 's',
    routineId: 'r',
    routineName: 'Pierna',
    status: 'inProgress',
    startedAt: '2026-12-16T10:00:00.000Z',
    exercises,
  };
}

describe('exerciseCompletion', () => {
  it('counts working sets only', () => {
    expect(exerciseCompletion(exercise('a', [warmup, done, pending]))).toEqual({
      done: 1,
      total: 2,
      isComplete: false,
    });
    expect(exerciseCompletion(exercise('a', [warmup, done])).isComplete).toBe(true);
  });
});

describe('carousel navigation', () => {
  const finished = exercise('finished', [done]);
  const open = exercise('open', [pending]);

  it('goes to the next unfinished exercise, wrapping to earlier ones', () => {
    expect(nextUnfinishedIndex(session([finished, finished, open]), 0)).toBe(2);
    expect(nextUnfinishedIndex(session([open, finished, finished]), 2)).toBe(0);
  });

  it('has nowhere to go when everything is done', () => {
    expect(nextUnfinishedIndex(session([finished, finished]), 0)).toBeNull();
  });

  it('opens a resumed workout at the first exercise with sets left', () => {
    expect(firstUnfinishedIndex(session([finished, open, open]))).toBe(1);
    expect(firstUnfinishedIndex(session([finished]))).toBe(0);
  });
});
