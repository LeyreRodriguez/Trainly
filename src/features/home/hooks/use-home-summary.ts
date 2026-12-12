import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';

import type { Routine } from '@/domain/routine';
import {
  pickNextRoutine,
  startOfWeek,
  summarizeWeek,
  type WeeklySummary,
  weekStreak,
} from '@/domain/training-summary';
import { listActiveRoutines } from '@/lib/database/repositories/routine-repository';
import {
  getLastCompletedRoutineId,
  listCompletedWorkoutsSince,
  listCompletedWorkoutStarts,
} from '@/lib/database/repositories/training-summary-repository';
import { getInProgressSession } from '@/lib/database/repositories/workout-session-repository';

export type HomeSummary = {
  nextRoutine: Routine | null;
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

      const [routines, lastRoutineId, inProgress, weekWorkouts, starts] = await Promise.all([
        listActiveRoutines(db),
        getLastCompletedRoutineId(db),
        getInProgressSession(db),
        listCompletedWorkoutsSince(db, weekStart.toISOString()),
        listCompletedWorkoutStarts(db, streakStart.toISOString()),
      ]);

      setState({
        status: 'ready',
        summary: {
          nextRoutine: pickNextRoutine(routines, lastRoutineId),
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
