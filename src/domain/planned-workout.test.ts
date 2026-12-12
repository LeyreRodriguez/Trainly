import { addDays, isLocalDate, toLocalDate } from './local-date';
import { createPlannedWorkout } from './planned-workout';

const dependencies = { createId: () => 'plan-1', now: () => '2026-12-15T10:00:00.000Z' };

describe('createPlannedWorkout', () => {
  it('plans a routine today or in the future', () => {
    expect(
      createPlannedWorkout(
        { routineId: 'legs', scheduledDate: '2026-12-15' },
        '2026-12-15',
        dependencies,
      ),
    ).toEqual({
      ok: true,
      plannedWorkout: {
        id: 'plan-1',
        routineId: 'legs',
        scheduledDate: '2026-12-15',
        createdAt: '2026-12-15T10:00:00.000Z',
      },
    });
  });

  it('rejects past days', () => {
    expect(
      createPlannedWorkout(
        { routineId: 'legs', scheduledDate: '2026-12-14' },
        '2026-12-15',
        dependencies,
      ),
    ).toEqual({ ok: false, error: 'pastDate' });
  });

  it('rejects invalid dates', () => {
    expect(
      createPlannedWorkout(
        { routineId: 'legs', scheduledDate: '2026-02-30' },
        '2026-01-01',
        dependencies,
      ),
    ).toEqual({ ok: false, error: 'invalidDate' });
  });
});

describe('local dates', () => {
  it('formats and validates local days', () => {
    expect(toLocalDate(new Date(2026, 0, 5, 23, 30))).toBe('2026-01-05');
    expect(isLocalDate('2026-12-31')).toBe(true);
    expect(isLocalDate('2026-13-01')).toBe(false);
    expect(isLocalDate('15/12/2026')).toBe(false);
  });

  it('adds days across months', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });
});
