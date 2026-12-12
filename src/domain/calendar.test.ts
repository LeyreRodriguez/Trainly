import {
  addMonths,
  buildDayEvents,
  buildDayMarkers,
  buildMonthGrid,
  type CalendarSession,
} from './calendar';
import type { PlannedWorkout } from './planned-workout';

function local(year: number, month: number, day: number, hour = 18): string {
  return new Date(year, month - 1, day, hour).toISOString();
}

function planned(id: string, routineId: string, scheduledDate: string): PlannedWorkout {
  return { id, routineId, scheduledDate, createdAt: local(2026, 12, 1) };
}

function session(id: string, routineId: string, day: number): CalendarSession {
  return {
    id,
    routineId,
    routineName: routineId,
    startedAt: local(2026, 12, day, 17),
    finishedAt: local(2026, 12, day, 18),
    exerciseCount: 4,
  };
}

describe('buildMonthGrid', () => {
  it('starts on the Monday before the 1st and has six weeks', () => {
    const grid = buildMonthGrid({ year: 2026, month: 11 }); // December 2026 starts on Tuesday
    expect(grid).toHaveLength(42);
    expect(grid[0]).toEqual({ date: '2026-11-30', isInMonth: false });
    expect(grid[1]).toEqual({ date: '2026-12-01', isInMonth: true });
    expect(grid[31]).toEqual({ date: '2026-12-31', isInMonth: true });
    expect(grid[41]).toEqual({ date: '2027-01-10', isInMonth: false });
  });

  it('starts on the 1st when the month begins on Monday', () => {
    expect(buildMonthGrid({ year: 2026, month: 5 })[0].date).toBe('2026-06-01');
  });
});

describe('addMonths', () => {
  it('crosses year boundaries', () => {
    expect(addMonths({ year: 2026, month: 11 }, 1)).toEqual({ year: 2027, month: 0 });
    expect(addMonths({ year: 2026, month: 0 }, -1)).toEqual({ year: 2025, month: 11 });
  });
});

describe('buildDayEvents', () => {
  it('marks a planned workout done when its routine was finished that day', () => {
    const events = buildDayEvents(
      '2026-12-15',
      [planned('p1', 'legs', '2026-12-15'), planned('p2', 'push', '2026-12-15')],
      [session('s1', 'legs', 15)],
    );
    expect(events).toEqual([
      {
        kind: 'planned',
        plannedWorkout: planned('p1', 'legs', '2026-12-15'),
        session: session('s1', 'legs', 15),
      },
      { kind: 'planned', plannedWorkout: planned('p2', 'push', '2026-12-15'), session: null },
    ]);
  });

  it('adds sessions that were not planned', () => {
    const events = buildDayEvents(
      '2026-12-15',
      [],
      [session('s1', 'legs', 15), session('s2', 'legs', 16)],
    );
    expect(events).toEqual([{ kind: 'unplanned', session: session('s1', 'legs', 15) }]);
  });

  it('ignores a session of the routine finished on another day', () => {
    const events = buildDayEvents(
      '2026-12-15',
      [planned('p1', 'legs', '2026-12-15')],
      [session('s1', 'legs', 14)],
    );
    expect(events).toEqual([
      { kind: 'planned', plannedWorkout: planned('p1', 'legs', '2026-12-15'), session: null },
    ]);
  });
});

describe('buildDayMarkers', () => {
  it('shows done over planned', () => {
    const markers = buildDayMarkers(
      [planned('p1', 'legs', '2026-12-15'), planned('p2', 'legs', '2026-12-18')],
      [session('s1', 'legs', 15)],
    );
    expect(markers.get('2026-12-15')).toBe('done');
    expect(markers.get('2026-12-18')).toBe('planned');
    expect(markers.get('2026-12-16')).toBeUndefined();
  });
});
