import type { PlannedWorkout } from './planned-workout';
import {
  createRecurringWorkouts,
  endSeries,
  expandRecurringWorkouts,
  mergePlannedWorkouts,
  type RecurringWorkout,
  skipDay,
  weekdayOf,
} from './recurring-workout';

const createdAt = '2026-12-01T10:00:00.000Z';
let counter = 0;
const dependencies = { createId: () => `id-${++counter}`, now: () => createdAt };

/** Mondays in the series of these tests. */
const mondays: RecurringWorkout = {
  id: 'mondays',
  routineId: 'pierna',
  weekday: 1,
  startsOn: '2026-12-02',
  endsOn: null,
  createdAt,
};

describe('weekdayOf', () => {
  it('numbers days from Monday (1) to Sunday (7)', () => {
    expect(weekdayOf('2026-12-14')).toBe(1);
    expect(weekdayOf('2026-12-16')).toBe(3);
    expect(weekdayOf('2026-12-20')).toBe(7);
  });

  it('works across daylight saving changes', () => {
    // Europe moves clocks on the last Sundays of March and October.
    expect(weekdayOf('2027-03-28')).toBe(7);
    expect(weekdayOf('2027-03-29')).toBe(1);
    expect(weekdayOf('2026-10-25')).toBe(7);
  });
});

describe('createRecurringWorkouts', () => {
  it('creates one series per weekday, sorted and without repeats', () => {
    const result = createRecurringWorkouts(
      { routineId: 'pierna', weekdays: [3, 1, 3], startsOn: '2026-12-16' },
      '2026-12-16',
      dependencies,
    );
    expect(result.ok && result.recurringWorkouts.map((item) => item.weekday)).toEqual([1, 3]);
    expect(result.ok && result.recurringWorkouts[0]).toMatchObject({
      routineId: 'pierna',
      startsOn: '2026-12-16',
      endsOn: null,
    });
  });

  it('needs at least one day and a start that is not in the past', () => {
    const input = { routineId: 'pierna', startsOn: '2026-12-16' };
    expect(createRecurringWorkouts({ ...input, weekdays: [] }, '2026-12-16', dependencies)).toEqual(
      { ok: false, error: 'noWeekdays' },
    );
    expect(
      createRecurringWorkouts({ ...input, weekdays: [1] }, '2026-12-17', dependencies),
    ).toEqual({ ok: false, error: 'pastDate' });
    expect(
      createRecurringWorkouts(
        { ...input, weekdays: [1], startsOn: '2026-02-30' },
        '2026-01-01',
        dependencies,
      ),
    ).toEqual({ ok: false, error: 'invalidDate' });
  });
});

describe('expandRecurringWorkouts', () => {
  const dates = (plans: PlannedWorkout[]) => plans.map((plan) => plan.scheduledDate);

  it('gives every Monday of the range, from the start of the series', () => {
    expect(dates(expandRecurringWorkouts([mondays], [], '2026-11-23', '2026-12-31'))).toEqual([
      '2026-12-07',
      '2026-12-14',
      '2026-12-21',
      '2026-12-28',
    ]);
  });

  it('marks each day as part of its series', () => {
    expect(expandRecurringWorkouts([mondays], [], '2026-12-14', '2026-12-14')).toEqual([
      {
        id: 'mondays@2026-12-14',
        routineId: 'pierna',
        scheduledDate: '2026-12-14',
        createdAt,
        recurringWorkoutId: 'mondays',
      },
    ]);
  });

  it('stops at the end of the series and leaves out skipped days', () => {
    const ended = { ...mondays, endsOn: '2026-12-21' };
    const skips = [skipDay('mondays', '2026-12-14', () => 'skip-1')];
    expect(dates(expandRecurringWorkouts([ended], skips, '2026-12-01', '2027-01-31'))).toEqual([
      '2026-12-07',
      '2026-12-21',
    ]);
  });

  it('keeps going over the change of year and clocks', () => {
    const sundays = { ...mondays, weekday: 7 as const, startsOn: '2027-03-01' };
    expect(dates(expandRecurringWorkouts([sundays], [], '2027-03-20', '2027-04-05'))).toEqual([
      '2027-03-21',
      '2027-03-28',
      '2027-04-04',
    ]);
  });
});

describe('mergePlannedWorkouts', () => {
  const oneOff: PlannedWorkout = {
    id: 'one-off',
    routineId: 'pierna',
    scheduledDate: '2026-12-14',
    createdAt: '2026-12-10T10:00:00.000Z',
  };

  it('does not show a routine twice on a day planned both ways', () => {
    const weekly = expandRecurringWorkouts([mondays], [], '2026-12-14', '2026-12-21');
    expect(mergePlannedWorkouts([oneOff], weekly).map((plan) => plan.id)).toEqual([
      'one-off',
      'mondays@2026-12-21',
    ]);
  });

  it('does not repeat a routine planned in two series on the same day', () => {
    const twice = [mondays, { ...mondays, id: 'mondays-2' }];
    const weekly = expandRecurringWorkouts(twice, [], '2026-12-14', '2026-12-14');
    expect(mergePlannedWorkouts([], weekly)).toHaveLength(1);
  });
});

describe('endSeries', () => {
  it('keeps the days before and ends the series the day before', () => {
    expect(endSeries(mondays, '2026-12-14')).toEqual({
      kind: 'update',
      recurringWorkout: { ...mondays, endsOn: '2026-12-13' },
    });
  });

  it('deletes a series that had not started yet', () => {
    expect(endSeries(mondays, '2026-12-02')).toEqual({ kind: 'delete' });
  });
});
