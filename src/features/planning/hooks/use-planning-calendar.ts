import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';

import type { CalendarMonth, CalendarSession } from '@/domain/calendar';
import { buildMonthGrid } from '@/domain/calendar';
import { createId, nowIso } from '@/domain/ids';
import { addDays, fromLocalDate, type LocalDate, toLocalDate } from '@/domain/local-date';
import {
  createPlannedWorkout,
  type PlannedWorkout,
  type PlanWorkoutError,
} from '@/domain/planned-workout';
import {
  createRecurringWorkouts,
  endSeries,
  type RecurringWorkoutError,
  skipDay,
  type Weekday,
} from '@/domain/recurring-workout';
import type { Routine } from '@/domain/routine';
import {
  deletePlannedWorkout,
  deleteRecurringWorkout,
  getRecurringWorkout,
  listCompletedSessionsBetween,
  listScheduledWorkouts,
  savePlannedWorkout,
  saveRecurringWorkouts,
  saveRecurringWorkoutSkip,
} from '@/lib/database/repositories/planned-workout-repository';
import { listActiveRoutines } from '@/lib/database/repositories/routine-repository';

export type PlanningCalendarData = {
  routines: Routine[];
  plannedWorkouts: PlannedWorkout[];
  sessions: CalendarSession[];
};

export type PlanningCalendarState =
  { status: 'loading' } | { status: 'error' } | { status: 'ready'; data: PlanningCalendarData };

/** Routines, plans and finished sessions for every day shown in the month grid. */
export function usePlanningCalendar(month: CalendarMonth) {
  const db = useSQLiteContext();
  const [state, setState] = useState<PlanningCalendarState>({ status: 'loading' });

  const load = useCallback(async () => {
    try {
      const grid = buildMonthGrid(month);
      const firstDay = grid[0].date;
      const lastDay = grid[grid.length - 1].date;
      const [routines, plannedWorkouts, sessions] = await Promise.all([
        listActiveRoutines(db),
        listScheduledWorkouts(db, firstDay, lastDay),
        listCompletedSessionsBetween(
          db,
          fromLocalDate(firstDay).toISOString(),
          fromLocalDate(addDays(lastDay, 1)).toISOString(),
        ),
      ]);
      setState({ status: 'ready', data: { routines, plannedWorkouts, sessions } });
    } catch (error: unknown) {
      console.error('Failed to load planning calendar', error);
      setState({ status: 'error' });
    }
  }, [db, month]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  async function planWorkout(
    routineId: string,
    scheduledDate: LocalDate,
  ): Promise<PlanWorkoutError | 'saveFailed' | null> {
    const result = createPlannedWorkout({ routineId, scheduledDate }, toLocalDate(new Date()), {
      createId,
      now: nowIso,
    });
    if (!result.ok) {
      return result.error;
    }
    try {
      await savePlannedWorkout(db, result.plannedWorkout);
    } catch (error: unknown) {
      console.error('Failed to plan workout', error);
      return 'saveFailed';
    }
    await load();
    return null;
  }

  /** Plans a routine every week on the given weekdays, starting on `startsOn`. */
  async function planWeekly(
    routineId: string,
    weekdays: readonly Weekday[],
    startsOn: LocalDate,
  ): Promise<RecurringWorkoutError | 'saveFailed' | null> {
    const result = createRecurringWorkouts(
      { routineId, weekdays, startsOn },
      toLocalDate(new Date()),
      { createId, now: nowIso },
    );
    if (!result.ok) {
      return result.error;
    }
    try {
      await saveRecurringWorkouts(db, result.recurringWorkouts);
    } catch (error: unknown) {
      console.error('Failed to plan weekly workout', error);
      return 'saveFailed';
    }
    await load();
    return null;
  }

  /** Removes a one-off plan, or takes this single day out of its weekly series. */
  async function removePlannedWorkout(plan: PlannedWorkout): Promise<boolean> {
    try {
      if (plan.recurringWorkoutId) {
        await saveRecurringWorkoutSkip(
          db,
          skipDay(plan.recurringWorkoutId, plan.scheduledDate, createId),
        );
      } else {
        await deletePlannedWorkout(db, plan.id);
      }
    } catch (error: unknown) {
      console.error('Failed to remove planned workout', error);
      return false;
    }
    await load();
    return true;
  }

  /** Stops a weekly series from this day on; the days before stay. */
  async function endWeeklySeries(plan: PlannedWorkout): Promise<boolean> {
    if (!plan.recurringWorkoutId) {
      return removePlannedWorkout(plan);
    }
    try {
      const recurring = await getRecurringWorkout(db, plan.recurringWorkoutId);
      if (recurring) {
        const change = endSeries(recurring, plan.scheduledDate);
        if (change.kind === 'delete') {
          await deleteRecurringWorkout(db, recurring.id);
        } else {
          await saveRecurringWorkouts(db, [change.recurringWorkout]);
        }
      }
    } catch (error: unknown) {
      console.error('Failed to end weekly series', error);
      return false;
    }
    await load();
    return true;
  }

  return {
    state,
    reload: load,
    planWorkout,
    planWeekly,
    removePlannedWorkout,
    endWeeklySeries,
  };
}
