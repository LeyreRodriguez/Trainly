import { toWorkoutSet, type WorkoutSetRow } from './workout-session-repository';

const pendingRow: WorkoutSetRow = {
  id: 'set-1',
  session_exercise_id: 'session-exercise-1',
  position: 0,
  kind: 'working',
  status: 'pending',
  weight_kg: null,
  reps: null,
  rpe: null,
  completed_at: null,
  rest_seconds: null,
  duration_seconds: null,
};

describe('toWorkoutSet', () => {
  it('maps a pending row', () => {
    expect(toWorkoutSet(pendingRow)).toEqual({
      id: 'set-1',
      position: 0,
      kind: 'working',
      status: 'pending',
    });
  });

  it('maps a completed row', () => {
    const completedRow: WorkoutSetRow = {
      ...pendingRow,
      status: 'completed',
      weight_kg: 60,
      reps: 8,
      rpe: 8.5,
      completed_at: '2026-12-11T18:00:00.000Z',
      rest_seconds: 120,
    };
    expect(toWorkoutSet(completedRow)).toEqual({
      id: 'set-1',
      position: 0,
      kind: 'working',
      status: 'completed',
      weightKg: 60,
      reps: 8,
      rpe: 8.5,
      completedAt: '2026-12-11T18:00:00.000Z',
      restSeconds: 120,
    });
  });

  it('throws for a completed row without weight', () => {
    expect(() => toWorkoutSet({ ...pendingRow, status: 'completed' })).toThrow();
  });
});

describe('toWorkoutSet with cardio', () => {
  it('maps a completed row with a duration and no weight or reps', () => {
    expect(
      toWorkoutSet({
        ...pendingRow,
        status: 'completed',
        completed_at: '2026-12-16T10:00:00.000Z',
        duration_seconds: 1620,
      }),
    ).toEqual({
      id: 'set-1',
      position: 0,
      kind: 'working',
      status: 'completed',
      durationSeconds: 1620,
      completedAt: '2026-12-16T10:00:00.000Z',
      restSeconds: null,
    });
  });
});
