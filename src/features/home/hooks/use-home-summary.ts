import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';

import { toLocalDate } from '@/domain/local-date';
import {
  type NextSession,
  pickNextSession,
  startOfWeek,
  summarizeWeek,
  type WeeklySummary,
  weekStreak,
} from '@/domain/training-summary';
import {
  listCompletedSessionsBetween,
  listScheduledWorkouts,
} from '@/lib/database/repositories/planned-workout-repository';
import { listActiveRoutines } from '@/lib/database/repositories/routine-repository';
import {
  getLastCompletedRoutineId,
  listCompletedWorkoutsSince,
  listCompletedWorkoutStarts,
} from '@/lib/database/repositories/training-summary-repository';
import { getInProgressSession } from '@/lib/database/repositories/workout-session-repository';

export type HomeSummary = {
  nextSession: NextSession | null;
  /** Routine name of the unfinished workout, if there is one. */
  inProgressRoutineName: string | null;
  week: WeeklySummary;
  streakWeeks: number;
};

export type HomeSummaryState =
  { status: 'loading' } | { status: 'error' } | { status: 'ready'; summary: HomeSummary };

/** How far back the streak looks. Longer streaks show as this maximum. */
const streakLookbackWeeks = 104;

export function useHomeSummary() {
  const db = useSQLiteContext();
  const [state, setState] = useState<HomeSummaryState>({ status: 'loading' });

  const load = useCallback(async () => {
    try {
      const now = new Date();
      const weekStart = startOfWeek(now);
      const streakStart = new Date(weekStart);
      streakStart.setDate(streakStart.getDate() - streakLookbackWeeks * 7);

      const today = toLocalDate(now);
      const dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const nextDayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);

      const [routines, lastRoutineId, inProgress, weekWorkouts, starts, plans, sessionsToday] =
        await Promise.all([
          listActiveRoutines(db),
          getLastCompletedRoutineId(db),
          getInProgressSession(db),
          listCompletedWorkoutsSince(db, weekStart.toISOString()),
          listCompletedWorkoutStarts(db, streakStart.toISOString()),
          listScheduledWorkouts(db, today, today),
          listCompletedSessionsBetween(db, dayStart.toISOString(), nextDayStart.toISOString()),
        ]);

      setState({
        status: 'ready',
        summary: {
          nextSession: pickNextSession(
            routines,
            lastRoutineId,
            plans.map((plan) => plan.routineId),
            sessionsToday.map((session) => session.routineId),
          ),
          inProgressRoutineName: inProgress?.routineName ?? null,
          week: summarizeWeek(weekWorkouts, now),
          streakWeeks: weekStreak(starts, now),
        },
      });
    } catch (error: unknown) {
      console.error('Failed to load home summary', error);
      setState({ status: 'error' });
    }
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  return { state, reload: load };
}
