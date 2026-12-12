import type { Id, IsoDateTime } from './ids';
import { addDays, type LocalDate, toLocalDate } from './local-date';
import type { PlannedWorkout } from './planned-workout';

export type CalendarMonth = { year: number; month: number }; // month: 0–11

export type CalendarDay = { date: LocalDate; isInMonth: boolean };

/** A completed session with only what the calendar needs. */
export type CalendarSession = {
  id: Id;
  routineId: Id;
  routineName: string;
  startedAt: IsoDateTime;
  finishedAt: IsoDateTime;
  exerciseCount: number;
};

export type DayEvent =
  | { kind: 'planned'; plannedWorkout: PlannedWorkout; session: CalendarSession | null }
  | { kind: 'unplanned'; session: CalendarSession };

export type DayMarker = 'done' | 'planned';

export function monthOf(date: Date): CalendarMonth {
  return { year: date.getFullYear(), month: date.getMonth() };
}

export function addMonths({ year, month }: CalendarMonth, months: number): CalendarMonth {
  const date = new Date(year, month + months, 1);
  return monthOf(date);
}

/** Six weeks starting on Monday, with leading and trailing days of adjacent months. */
export function buildMonthGrid({ year, month }: CalendarMonth): CalendarDay[] {
  const firstOfMonth = new Date(year, month, 1);
  const daysSinceMonday = (firstOfMonth.getDay() + 6) % 7;
  const gridStart = addDays(toLocalDate(firstOfMonth), -daysSinceMonday);
  const monthPrefix = toLocalDate(firstOfMonth).slice(0, 7);

  return Array.from({ length: 42 }, (_, index) => {
    const date = addDays(gridStart, index);
    return { date, isInMonth: date.startsWith(monthPrefix) };
  });
}

/** Local day on which a session was finished. */
export function sessionDate(session: CalendarSession): LocalDate {
  return toLocalDate(new Date(session.finishedAt));
}

/**
 * Events of a day: each planned workout, done if a session of that routine finished that day,
 * plus sessions finished that day that were not planned.
 */
export function buildDayEvents(
  date: LocalDate,
  plannedWorkouts: readonly PlannedWorkout[],
  sessions: readonly CalendarSession[],
): DayEvent[] {
  const remaining = sessions.filter((session) => sessionDate(session) === date);
  const events: DayEvent[] = plannedWorkouts
    .filter((planned) => planned.scheduledDate === date)
    .map((plannedWorkout) => {
      const index = remaining.findIndex(
        (session) => session.routineId === plannedWorkout.routineId,
      );
      const [session] = index === -1 ? [null] : remaining.splice(index, 1);
      return { kind: 'planned', plannedWorkout, session };
    });
  return [...events, ...remaining.map((session) => ({ kind: 'unplanned' as const, session }))];
}

/** Dot under each day: done wins over planned. */
export function buildDayMarkers(
  plannedWorkouts: readonly PlannedWorkout[],
  sessions: readonly CalendarSession[],
): Map<LocalDate, DayMarker> {
  const markers = new Map<LocalDate, DayMarker>();
  for (const planned of plannedWorkouts) {
    markers.set(planned.scheduledDate, 'planned');
  }
  for (const session of sessions) {
    markers.set(sessionDate(session), 'done');
  }
  return markers;
}
