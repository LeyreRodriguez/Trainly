import type { Id, IsoDateTime } from './ids';
import { addDays, fromLocalDate, isLocalDate, type LocalDate } from './local-date';
import type { PlannedWorkout } from './planned-workout';

/** ISO weekday: 1 = Monday … 7 = Sunday. */
export type Weekday = 1 | 2 | 3 | 4 | 5 | 6 | 7;
export const weekdays: readonly Weekday[] = [1, 2, 3, 4, 5, 6, 7];

/** A routine planned every week on one weekday, from `startsOn` (until `endsOn`, if set). */
export type RecurringWorkout = {
  id: Id;
  routineId: Id;
  weekday: Weekday;
  startsOn: LocalDate;
  /** Last day included; null = no end. */
  endsOn: LocalDate | null;
  createdAt: IsoDateTime;
};

/** One day taken out of a series ("Quitar solo este día"). */
export type RecurringWorkoutSkip = { id: Id; recurringWorkoutId: Id; skippedDate: LocalDate };

export function weekdayOf(date: LocalDate): Weekday {
  return (((fromLocalDate(date).getDay() + 6) % 7) + 1) as Weekday;
}

export type RecurringWorkoutError = 'noWeekdays' | 'invalidDate' | 'pastDate';

export type RecurringWorkoutResult =
  { ok: true; recurringWorkouts: RecurringWorkout[] } | { ok: false; error: RecurringWorkoutError };

type Dependencies = { createId: () => Id; now: () => IsoDateTime };

/** Plans a routine every week on the given weekdays, starting on `startsOn` (today or later). */
export function createRecurringWorkouts(
  input: { routineId: Id; weekdays: readonly Weekday[]; startsOn: LocalDate },
  today: LocalDate,
  { createId, now }: Dependencies,
): RecurringWorkoutResult {
  const days = [...new Set(input.weekdays)].filter((day) => weekdays.includes(day)).sort();
  if (days.length === 0) {
    return { ok: false, error: 'noWeekdays' };
  }
  if (!isLocalDate(input.startsOn)) {
    return { ok: false, error: 'invalidDate' };
  }
  if (input.startsOn < today) {
    return { ok: false, error: 'pastDate' };
  }
  const createdAt = now();
  return {
    ok: true,
    recurringWorkouts: days.map((weekday) => ({
      id: createId(),
      routineId: input.routineId,
      weekday,
      startsOn: input.startsOn,
      endsOn: null,
      createdAt,
    })),
  };
}

/**
 * Every day of the series between `from` and `to` (both included), as planned workouts.
 * Days before it starts, after it ends and skipped days are left out.
 */
export function expandRecurringWorkouts(
  recurringWorkouts: readonly RecurringWorkout[],
  skips: readonly RecurringWorkoutSkip[],
  from: LocalDate,
  to: LocalDate,
): PlannedWorkout[] {
  const skipped = new Set(skips.map((skip) => `${skip.recurringWorkoutId}@${skip.skippedDate}`));
  const occurrences: PlannedWorkout[] = [];
  for (const recurring of recurringWorkouts) {
    const first = recurring.startsOn > from ? recurring.startsOn : from;
    const last = recurring.endsOn !== null && recurring.endsOn < to ? recurring.endsOn : to;
    if (first > last) {
      continue;
    }
    const offset = (recurring.weekday - weekdayOf(first) + 7) % 7;
    for (let date = addDays(first, offset); date <= last; date = addDays(date, 7)) {
      const id = `${recurring.id}@${date}`;
      if (!skipped.has(id)) {
        occurrences.push({
          id,
          routineId: recurring.routineId,
          scheduledDate: date,
          createdAt: recurring.createdAt,
          recurringWorkoutId: recurring.id,
        });
      }
    }
  }
  return occurrences;
}

/**
 * One-off plans plus the weekly ones, by day. A weekly day is left out when the same routine
 * is also planned one-off that day, so it isn't shown twice.
 */
export function mergePlannedWorkouts(
  oneOff: readonly PlannedWorkout[],
  recurring: readonly PlannedWorkout[],
): PlannedWorkout[] {
  const planned = new Set(oneOff.map((plan) => `${plan.routineId}@${plan.scheduledDate}`));
  const seen = new Set<string>();
  const weekly = recurring.filter((plan) => {
    const key = `${plan.routineId}@${plan.scheduledDate}`;
    if (planned.has(key) || seen.has(key)) {
      return false;
    }
    seen.add(key);
    return true;
  });
  return [...oneOff, ...weekly].sort(
    (first, second) =>
      first.scheduledDate.localeCompare(second.scheduledDate) ||
      first.createdAt.localeCompare(second.createdAt),
  );
}

/** Takes a single day out of a series. */
export function skipDay(
  recurringWorkoutId: Id,
  date: LocalDate,
  createId: () => Id,
): RecurringWorkoutSkip {
  return { id: createId(), recurringWorkoutId, skippedDate: date };
}

/**
 * Stops a series from `date` on ("Quitar este y los siguientes"); earlier days stay in the
 * calendar. A series that hadn't started yet by then is deleted.
 */
export function endSeries(
  recurring: RecurringWorkout,
  date: LocalDate,
): { kind: 'delete' } | { kind: 'update'; recurringWorkout: RecurringWorkout } {
  const lastDay = addDays(date, -1);
  if (lastDay < recurring.startsOn) {
    return { kind: 'delete' };
  }
  return { kind: 'update', recurringWorkout: { ...recurring, endsOn: lastDay } };
}
