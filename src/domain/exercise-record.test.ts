import { exerciseRecord } from './exercise-record';
import type { CompletedSession } from './progress';
import type { SessionExercise, WorkoutSet } from './workout-session';

let setId = 0;
function weightSet(
  weightKg: number,
  reps: number,
  kind: WorkoutSet['kind'] = 'working',
): WorkoutSet {
  return {
    id: `set-${++setId}`,
    position: 0,
    kind,
    status: 'completed',
    weightKg,
    reps,
    rpe: null,
    completedAt: '2026-12-01T10:00:00.000Z',
    restSeconds: null,
  };
}

function durationSet(minutes: number): WorkoutSet {
  return {
    id: `set-${++setId}`,
    position: 0,
    kind: 'working',
    status: 'completed',
    durationSeconds: minutes * 60,
    completedAt: '2026-12-01T10:00:00.000Z',
    restSeconds: null,
  };
}

function exercise(exerciseId: string, sets: WorkoutSet[]): SessionExercise {
  return {
    id: `${exerciseId}-${++setId}`,
    exerciseId,
    exerciseName: { kind: 'catalog', translationKey: `exercises.${exerciseId}` },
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

function session(startedAt: string, exercises: SessionExercise[]): CompletedSession {
  return {
    id: startedAt,
    routineId: 'r1',
    routineName: 'Pierna',
    status: 'completed',
    startedAt,
    finishedAt: startedAt,
    exercises,
  };
}

const pending: WorkoutSet = { id: 'p', position: 0, kind: 'working', status: 'pending' };

describe('exerciseRecord', () => {
  it('is empty for an exercise never done (pending sets do not count)', () => {
    expect(
      exerciseRecord([session('2026-12-01T10:00:00Z', [exercise('squat', [pending])])], 'squat'),
    ).toEqual({
      sessions: 0,
      lastTrainedAt: null,
      heaviest: null,
      bestOneRepMax: null,
      longestMinutes: null,
    });
  });

  it('finds the heaviest set, the best 1RM and their dates', () => {
    const sessions = [
      session('2026-12-10T10:00:00Z', [exercise('squat', [weightSet(100, 3), weightSet(90, 10)])]),
      session('2026-12-01T10:00:00Z', [exercise('squat', [weightSet(95, 5)])]),
      session('2026-12-05T10:00:00Z', [exercise('bench', [weightSet(200, 1)])]),
    ];
    const record = exerciseRecord(sessions, 'squat');

    expect(record.sessions).toBe(2);
    expect(record.lastTrainedAt).toBe('2026-12-10T10:00:00Z');
    expect(record.heaviest).toEqual({ value: 100, reps: 3, date: '2026-12-10T10:00:00Z' });
    // 90 × (1 + 10/30) = 120 beats 100 × 1.1 = 110
    expect(record.bestOneRepMax?.value).toBeCloseTo(120);
    expect(record.bestOneRepMax?.date).toBe('2026-12-10T10:00:00Z');
  });

  it('keeps the first date for a tied record, and more reps win at the same weight', () => {
    const sessions = [
      session('2026-12-01T10:00:00Z', [exercise('squat', [weightSet(100, 3)])]),
      session('2026-12-08T10:00:00Z', [exercise('squat', [weightSet(100, 3)])]),
      session('2026-12-15T10:00:00Z', [exercise('squat', [weightSet(100, 4)])]),
    ];
    expect(exerciseRecord(sessions.slice(0, 2), 'squat').heaviest?.date).toBe(
      '2026-12-01T10:00:00Z',
    );
    expect(exerciseRecord(sessions, 'squat').heaviest).toEqual({
      value: 100,
      reps: 4,
      date: '2026-12-15T10:00:00Z',
    });
  });

  it('counts a heavy warm-up as lifted but not for the 1RM', () => {
    const record = exerciseRecord(
      [
        session('2026-12-01T10:00:00Z', [
          exercise('squat', [weightSet(120, 1, 'warmup'), weightSet(100, 5)]),
        ]),
      ],
      'squat',
    );
    expect(record.heaviest?.value).toBe(120);
    expect(record.bestOneRepMax?.value).toBeCloseTo(100 * (1 + 5 / 30));
  });

  it('finds the longest cardio set', () => {
    const record = exerciseRecord(
      [
        session('2026-12-01T10:00:00Z', [exercise('treadmill', [durationSet(20)])]),
        session('2026-12-09T10:00:00Z', [
          exercise('treadmill', [durationSet(27), durationSet(10)]),
        ]),
      ],
      'treadmill',
    );
    expect(record.longestMinutes).toEqual({ value: 27, date: '2026-12-09T10:00:00Z' });
    expect(record.heaviest).toBeNull();
  });
});
