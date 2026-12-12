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
import type { Routine } from '@/domain/routine';
import {
  deletePlannedWorkout,
  listCompletedSessionsBetween,
  listPlannedWorkouts,
  savePlannedWorkout,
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
        listPlannedWorkouts(db, firstDay, lastDay),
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

  async function removePlannedWorkout(id: string): Promise<boolean> {
    try {
      await deletePlannedWorkout(db, id);
    } catch (error: unknown) {
      console.error('Failed to remove planned workout', error);
      return false;
    }
    await load();
    return true;
  }

  return { state, reload: load, planWorkout, removePlannedWorkout };
}
