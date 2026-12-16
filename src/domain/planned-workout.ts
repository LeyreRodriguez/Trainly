import type { Id, IsoDateTime } from './ids';
import { isLocalDate, type LocalDate } from './local-date';

export type PlannedWorkout = {
  id: Id;
  routineId: Id;
  scheduledDate: LocalDate;
  createdAt: IsoDateTime;
  /** Set when this day comes from a weekly series instead of a one-off plan. */
  recurringWorkoutId?: Id;
};

export type PlanWorkoutError = 'invalidDate' | 'pastDate';

export type PlanWorkoutResult =
  { ok: true; plannedWorkout: PlannedWorkout } | { ok: false; error: PlanWorkoutError };

type Dependencies = { createId: () => Id; now: () => IsoDateTime };

/** Plans a routine on a day. Today and future days only. */
export function createPlannedWorkout(
  input: { routineId: Id; scheduledDate: LocalDate },
  today: LocalDate,
  { createId, now }: Dependencies,
): PlanWorkoutResult {
  if (!isLocalDate(input.scheduledDate)) {
    return { ok: false, error: 'invalidDate' };
  }
  // ISO dates compare correctly as strings.
  if (input.scheduledDate < today) {
    return { ok: false, error: 'pastDate' };
  }
  return {
    ok: true,
    plannedWorkout: {
      id: createId(),
      routineId: input.routineId,
      scheduledDate: input.scheduledDate,
      createdAt: now(),
    },
  };
}
