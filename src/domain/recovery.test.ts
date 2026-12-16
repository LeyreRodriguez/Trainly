import {
  consecutiveTrainingDays,
  effortFactor,
  type FatigueSet,
  muscleRecovery,
  overallRecovery,
  recoveryLevel,
  recoveryStatus,
  recoveryTips,
  remainingFatigue,
} from './recovery';

const now = new Date('2026-12-16T12:00:00.000Z');
const hoursAgo = (hours: number) => new Date(now.getTime() - hours * 3_600_000).toISOString();

function sets(count: number, set: Partial<FatigueSet> & { hours: number }): FatigueSet[] {
  return Array.from({ length: count }, () => ({
    muscleGroup: set.muscleGroup ?? 'quads',
    completedAt: hoursAgo(set.hours),
    rpe: set.rpe ?? null,
  }));
}

describe('remainingFatigue', () => {
  it('is all of it right after the set, half after a quarter of the recovery time', () => {
    expect(remainingFatigue(0, 72)).toBe(1);
    expect(remainingFatigue(18, 72)).toBeCloseTo(0.5);
    expect(remainingFatigue(72, 72)).toBeCloseTo(1 / 16);
  });

  it('never goes above 1 for a future time', () => {
    expect(remainingFatigue(-5, 48)).toBe(1);
  });
});

describe('effortFactor', () => {
  it('counts harder sets more', () => {
    expect([null, 6, 7, 8, 9, 10].map((rpe) => effortFactor(rpe as never))).toEqual([
      1, 0.75, 1, 1.25, 1.5, 1.5,
    ]);
  });
});

describe('recoveryLevel', () => {
  it.each([
    [100, 'optimal'],
    [80, 'optimal'],
    [79, 'moderate'],
    [50, 'moderate'],
    [49, 'high'],
    [0, 'high'],
  ])('%p%% is %s', (percent, level) => {
    expect(recoveryLevel(percent)).toBe(level);
  });
});

describe('muscleRecovery', () => {
  it('is empty with no sets', () => {
    expect(muscleRecovery([], now)).toEqual([]);
  });

  it('starts at 100 − 10 per set and recovers over time', () => {
    const [justNow] = muscleRecovery(sets(6, { hours: 0 }), now);
    const [dayAfter] = muscleRecovery(sets(6, { hours: 18 }), now);

    expect(justNow).toMatchObject({ muscleGroup: 'quads', recoveryPercent: 40, sets: 6 });
    expect(dayAfter.recoveryPercent).toBe(70);
  });

  it('caps fatigue so recovery never goes below 0', () => {
    expect(muscleRecovery(sets(20, { hours: 0 }), now)[0].recoveryPercent).toBe(0);
  });

  it('weights sets by RPE', () => {
    const [hard] = muscleRecovery(sets(4, { hours: 0, rpe: 9 }), now);
    const [easy] = muscleRecovery(sets(4, { hours: 0, rpe: 6 }), now);

    expect(hard.recoveryPercent).toBe(40);
    expect(easy.recoveryPercent).toBe(70);
  });

  it('recovers small groups faster than large ones', () => {
    const result = muscleRecovery(
      [...sets(6, { hours: 24, muscleGroup: 'biceps' }), ...sets(6, { hours: 24 })],
      now,
    );
    const percent = (group: string) =>
      result.find((muscle) => muscle.muscleGroup === group)?.recoveryPercent;

    expect(percent('biceps')).toBeGreaterThan(percent('quads') ?? 100);
    expect(result[0].muscleGroup).toBe('quads');
  });

  it('ignores cardio and sets older than a week', () => {
    const result = muscleRecovery(
      [...sets(3, { hours: 1, muscleGroup: 'cardio' }), ...sets(3, { hours: 8 * 24 })],
      now,
    );
    expect(result).toEqual([]);
  });

  it('keeps the latest workout of each group', () => {
    const [quads] = muscleRecovery([...sets(1, { hours: 50 }), ...sets(1, { hours: 5 })], now);
    expect(quads.lastTrainedAt).toBe(hoursAgo(5));
  });
});

describe('overallRecovery', () => {
  it('is 100 with nothing trained', () => {
    expect(overallRecovery([])).toBe(100);
  });

  it('weights each group by its sets', () => {
    const muscles = muscleRecovery(
      [...sets(6, { hours: 0 }), ...sets(2, { hours: 0, muscleGroup: 'biceps' })],
      now,
    );
    // quads 40% × 6 sets, biceps 80% × 2 sets → 50%
    expect(overallRecovery(muscles)).toBe(50);
  });
});

describe('consecutiveTrainingDays', () => {
  const localNow = new Date(2026, 11, 16, 20);
  const day = (dayOfMonth: number) => new Date(2026, 11, dayOfMonth, 10).toISOString();

  it('counts back from today', () => {
    expect(consecutiveTrainingDays([day(16), day(15), day(14), day(12)], localNow)).toBe(3);
  });

  it('counts back from yesterday when there is no workout today yet', () => {
    expect(consecutiveTrainingDays([day(15), day(14)], localNow)).toBe(2);
  });

  it('counts two workouts on one day once, and is 0 with a gap', () => {
    expect(consecutiveTrainingDays([day(16), day(16)], localNow)).toBe(1);
    expect(consecutiveTrainingDays([day(13)], localNow)).toBe(0);
  });
});

describe('recoveryTips', () => {
  it('suggests rest after 4 days in a row, avoids the most fatigued group and names a ready one', () => {
    const muscles = muscleRecovery(
      [...sets(8, { hours: 10 }), ...sets(3, { hours: 70, muscleGroup: 'chest' })],
      now,
    );

    expect(recoveryTips(muscles, 4)).toEqual([
      { kind: 'restDay', days: 4 },
      { kind: 'avoid', muscleGroup: 'quads', lastTrainedAt: hoursAgo(10) },
      { kind: 'ready', muscleGroup: 'chest' },
    ]);
  });

  it('gives no tips with no data and a short streak', () => {
    expect(recoveryTips([], 2)).toEqual([]);
  });
});

describe('recoveryStatus', () => {
  it('is fully recovered with no workouts', () => {
    expect(recoveryStatus([], [], now)).toEqual({
      overallPercent: 100,
      level: 'optimal',
      muscles: [],
      tips: [],
    });
  });
});
