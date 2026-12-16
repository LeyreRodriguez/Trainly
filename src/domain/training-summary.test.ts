import type { Routine, RoutineExercise } from './routine';
import {
  type CompletedWorkout,
  dayPeriod,
  estimateRoutineMinutes,
  pickNextRoutine,
  pickNextSession,
  startOfWeek,
  summarizeWeek,
  weekStreak,
} from './training-summary';

/** Local-time ISO string, so tests don't depend on the machine's time zone. */
function local(year: number, month: number, day: number, hour = 10, minute = 0): string {
  return new Date(year, month - 1, day, hour, minute).toISOString();
}

// Wednesday 16 December 2026, 18:00 local time.
const now = new Date(2026, 11, 16, 18, 0);

function workout(overrides: Partial<CompletedWorkout>): CompletedWorkout {
  return {
    id: 'w',
    routineId: 'r',
    startedAt: local(2026, 12, 15, 10),
    finishedAt: local(2026, 12, 15, 11),
    completedSets: [],
    ...overrides,
  };
}

function routine(id: string, exercises: Partial<RoutineExercise>[] = []): Routine {
  return {
    id,
    name: id,
    createdAt: local(2026, 1, 1),
    updatedAt: local(2026, 1, 1),
    archivedAt: null,
    exercises: exercises.map((exercise, index) => ({
      id: `${id}-${index}`,
      exerciseId: 'squat',
      position: index,
      warmupSets: 0,
      workingSets: 3,
      targetRepsMin: 8,
      targetRepsMax: 12,
      targetRestSeconds: 120,
      targetDurationSeconds: null,
      notes: null,
      ...exercise,
    })),
  };
}

describe('startOfWeek', () => {
  it('returns Monday at midnight local time', () => {
    expect(startOfWeek(now)).toEqual(new Date(2026, 11, 14));
  });

  it('treats Sunday as the end of the week', () => {
    expect(startOfWeek(new Date(2026, 11, 20, 23, 59))).toEqual(new Date(2026, 11, 14));
  });
});

describe('summarizeWeek', () => {
  it('sums sessions, working volume and time of this week only', () => {
    const summary = summarizeWeek(
      [
        workout({
          startedAt: local(2026, 12, 14, 9),
          finishedAt: local(2026, 12, 14, 10, 15),
          completedSets: [
            { kind: 'warmup', weightKg: 40, reps: 10 },
            { kind: 'working', weightKg: 100, reps: 5 },
            { kind: 'working', weightKg: 100, reps: 5 },
          ],
        }),
        workout({
          startedAt: local(2026, 12, 16, 8),
          finishedAt: local(2026, 12, 16, 8, 45),
          completedSets: [{ kind: 'working', weightKg: 60, reps: 10 }],
        }),
        // Previous Sunday: not counted.
        workout({ startedAt: local(2026, 12, 13, 20), finishedAt: local(2026, 12, 13, 21) }),
      ],
      now,
    );

    expect(summary).toEqual({ sessions: 2, volumeKg: 1600, trainedSeconds: 120 * 60 });
  });

  it('returns zeros without workouts', () => {
    expect(summarizeWeek([], now)).toEqual({ sessions: 0, volumeKg: 0, trainedSeconds: 0 });
  });
});

describe('weekStreak', () => {
  it('counts consecutive weeks including the current one', () => {
    const starts = [local(2026, 12, 15), local(2026, 12, 9), local(2026, 12, 1)];
    expect(weekStreak(starts, now)).toBe(3);
  });

  it('keeps the streak while the current week has no workouts yet', () => {
    expect(weekStreak([local(2026, 12, 9), local(2026, 12, 2)], now)).toBe(2);
  });

  it('stops at the first week without workouts', () => {
    expect(weekStreak([local(2026, 12, 15), local(2026, 12, 1)], now)).toBe(1);
  });

  it('is zero without recent workouts', () => {
    expect(weekStreak([local(2026, 11, 20)], now)).toBe(0);
  });
});

describe('pickNextRoutine', () => {
  const routines = [routine('a'), routine('b'), routine('c')];

  it('returns the routine after the last one trained', () => {
    expect(pickNextRoutine(routines, 'a')?.id).toBe('b');
  });

  it('wraps around after the last routine', () => {
    expect(pickNextRoutine(routines, 'c')?.id).toBe('a');
  });

  it('returns the first routine when the last one is unknown or archived', () => {
    expect(pickNextRoutine(routines, null)?.id).toBe('a');
    expect(pickNextRoutine(routines, 'deleted')?.id).toBe('a');
  });

  it('returns null without routines', () => {
    expect(pickNextRoutine([], 'a')).toBeNull();
  });
});

describe('estimateRoutineMinutes', () => {
  it('adds rest plus work time for every set and rounds to 5 minutes', () => {
    // (1 + 3) sets × (120 + 40) s + 3 sets × (90 + 40) s = 1030 s ≈ 17 min → 15
    const legDay = routine('legs', [{ warmupSets: 1 }, { targetRestSeconds: 90 }]);
    expect(estimateRoutineMinutes(legDay)).toBe(15);
  });

  it('never returns less than 5 minutes', () => {
    expect(estimateRoutineMinutes(routine('empty'))).toBe(5);
  });
});

describe('dayPeriod', () => {
  it.each([
    [7, 'morning'],
    [13, 'morning'],
    [14, 'afternoon'],
    [20, 'afternoon'],
    [21, 'evening'],
    [2, 'evening'],
  ])('at %i:00 is %s', (hour, period) => {
    expect(dayPeriod(new Date(2026, 11, 16, hour))).toBe(period);
  });
});

describe('pickNextSession', () => {
  const legs = routine('legs');
  const push = routine('push');
  const pull = routine('pull');
  const routines = [legs, push, pull];

  it('prefers a workout planned for today', () => {
    expect(pickNextSession(routines, 'legs', ['pull'], [])).toEqual({
      routine: pull,
      isPlannedToday: true,
    });
  });

  it("skips today's plans that are already done and takes the next pending one", () => {
    expect(pickNextSession(routines, 'legs', ['pull', 'legs'], ['pull'])).toEqual({
      routine: legs,
      isPlannedToday: true,
    });
  });

  it('counts each finished workout against one plan only', () => {
    expect(pickNextSession(routines, null, ['push', 'push'], ['push'])).toEqual({
      routine: push,
      isPlannedToday: true,
    });
  });

  it('falls back to the rotation when every plan is done or nothing is planned', () => {
    expect(pickNextSession(routines, 'legs', ['pull'], ['pull'])).toEqual({
      routine: push,
      isPlannedToday: false,
    });
    expect(pickNextSession(routines, 'pull', [], [])).toEqual({
      routine: legs,
      isPlannedToday: false,
    });
  });

  it('skips plans of deleted routines and is null with no routines', () => {
    expect(pickNextSession(routines, null, ['archived'], [])).toEqual({
      routine: legs,
      isPlannedToday: false,
    });
    expect(pickNextSession([], null, ['legs'], [])).toBeNull();
  });
});
