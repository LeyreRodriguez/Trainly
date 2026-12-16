import {
  cardioProgress,
  type CompletedSession,
  estimatedOneRepMax,
  exerciseProgress,
  overallStats,
  summarizeSession,
  trainedCardioExercises,
  trainedExercises,
  weeklyCardioMinutes,
  weeklyVolume,
} from './progress';
import type { SessionExercise, WorkoutSet } from './workout-session';

function logged(id: string, weightKg: number, reps: number, kind: WorkoutSet['kind'] = 'working') {
  return {
    id,
    position: 0,
    kind,
    status: 'completed' as const,
    weightKg,
    reps,
    rpe: null,
    completedAt: '2026-12-01T10:00:00.000Z',
    restSeconds: null,
  };
}

function exercise(exerciseId: string, sets: WorkoutSet[]): SessionExercise {
  return {
    id: `${exerciseId}-session`,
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

function session(
  id: string,
  startedAt: string,
  exercises: SessionExercise[],
  minutes = 60,
): CompletedSession {
  return {
    id,
    routineId: 'routine-1',
    routineName: 'Pierna A',
    status: 'completed',
    startedAt,
    finishedAt: new Date(Date.parse(startedAt) + minutes * 60_000).toISOString(),
    exercises,
  };
}

const cardio = (id: string, minutes: number): WorkoutSet => ({
  id,
  position: 0,
  kind: 'working',
  status: 'completed',
  durationSeconds: minutes * 60,
  completedAt: '2026-12-01T10:00:00.000Z',
  restSeconds: null,
});

// Local dates, so week buckets don't depend on the machine's time zone.
const localIso = (year: number, month: number, day: number) =>
  new Date(year, month - 1, day, 18).toISOString();

const first = session('s1', localIso(2026, 12, 1), [
  exercise('squat', [
    logged('a', 40, 10, 'warmup'),
    logged('b', 100, 5),
    logged('c', 100, 5),
    { id: 'd', position: 3, kind: 'working', status: 'pending' },
  ]),
]);
const second = session('s2', localIso(2026, 12, 10), [
  exercise('squat', [logged('e', 105, 5)]),
  exercise('curl', [logged('f', 12, 10)]),
]);

describe('estimatedOneRepMax', () => {
  it('uses the Epley formula', () => {
    expect(estimatedOneRepMax(100, 5)).toBeCloseTo(116.67, 2);
  });

  it('returns the weight itself for a single rep', () => {
    expect(estimatedOneRepMax(120, 1)).toBe(120);
  });
});

describe('summarizeSession', () => {
  it('counts working volume only, but every logged set', () => {
    expect(summarizeSession(first)).toEqual({
      durationSeconds: 3600,
      volumeKg: 1000,
      completedSets: 3,
      exercises: 1,
    });
  });
});

describe('overallStats', () => {
  it('adds up sessions, time and this month', () => {
    const older = session('s0', localIso(2026, 11, 20), [], 30);

    expect(overallStats([first, second, older], new Date(2026, 11, 15))).toEqual({
      sessions: 3,
      trainedSeconds: 9000,
      sessionsThisMonth: 2,
    });
  });
});

describe('weeklyVolume', () => {
  it('buckets volume by Monday-based week, oldest first', () => {
    const weeks = weeklyVolume([first, second], new Date(2026, 11, 15), 3);

    expect(weeks.map((week) => [week.weekStart.getDate(), week.volumeKg])).toEqual([
      [30, 1000],
      [7, 645],
      [14, 0],
    ]);
  });
});

describe('trainedExercises', () => {
  it('lists exercises with logged working sets, most recent first', () => {
    expect(
      trainedExercises([first, second]).map((item) => [item.exerciseId, item.sessions]),
    ).toEqual([
      ['squat', 2],
      ['curl', 1],
    ]);
  });
});

describe('exerciseProgress', () => {
  it('builds the e1RM series and the bests', () => {
    const progress = exerciseProgress([second, first], 'squat');

    expect(progress.points.map((point) => Math.round(point.estimatedOneRepMaxKg))).toEqual([
      117, 123,
    ]);
    expect(progress.bestWeightKg).toBe(105);
    expect(progress.totalVolumeKg).toBe(1525);
    expect(progress.bestSets.map((set) => set.sessionId)).toEqual(['s2', 's1']);
  });

  it('is empty for an exercise never trained', () => {
    expect(exerciseProgress([first], 'bench')).toEqual({
      points: [],
      bestWeightKg: 0,
      bestEstimatedOneRepMaxKg: 0,
      totalVolumeKg: 0,
      bestSets: [],
    });
  });
});

describe('cardio sets', () => {
  const workout = session('s1', '2026-12-01T10:00:00.000Z', [
    exercise('squat', [logged('a', 100, 5)]),
    {
      ...exercise('treadmill', [cardio('b', 27)]),
      tracking: 'duration',
      targetDurationSeconds: 1620,
    },
  ]);

  it('count as completed sets but add no volume', () => {
    expect(summarizeSession(workout)).toMatchObject({
      volumeKg: 500,
      completedSets: 2,
      exercises: 2,
    });
  });

  it('are left out of the strength exercises', () => {
    expect(trainedExercises([workout]).map((item) => item.exerciseId)).toEqual(['squat']);
  });
});

describe('cardio progress', () => {
  const treadmill = (minutes: number[]) => ({
    ...exercise(
      'treadmill',
      minutes.map((value, index) => cardio(`c${index}`, value)),
    ),
    tracking: 'duration' as const,
  });
  const sessions = [
    session('s1', localIso(2026, 12, 1), [treadmill([20])]),
    session('s2', localIso(2026, 12, 9), [
      treadmill([27, 5]),
      exercise('squat', [logged('a', 100, 5)]),
    ]),
    session('s3', localIso(2026, 12, 10), [treadmill([25])]),
  ];
  const now = new Date(2026, 11, 11, 12);

  it('adds cardio minutes per week, oldest first', () => {
    const weeks = weeklyCardioMinutes(sessions, now, 3);
    expect(weeks.map((week) => week.minutes)).toEqual([0, 20, 57]);
  });

  it('lists only exercises with cardio sets', () => {
    expect(
      trainedCardioExercises(sessions).map((item) => [item.exerciseId, item.sessions]),
    ).toEqual([['treadmill', 3]]);
  });

  it('gives minutes per workout, the total and the longest one with its date', () => {
    expect(cardioProgress(sessions, 'treadmill')).toEqual({
      points: [
        { date: localIso(2026, 12, 1), minutes: 20 },
        { date: localIso(2026, 12, 9), minutes: 32 },
        { date: localIso(2026, 12, 10), minutes: 25 },
      ],
      totalMinutes: 77,
      longest: { date: localIso(2026, 12, 9), minutes: 32 },
    });
    expect(cardioProgress(sessions, 'bike')).toEqual({
      points: [],
      totalMinutes: 0,
      longest: null,
    });
  });
});
