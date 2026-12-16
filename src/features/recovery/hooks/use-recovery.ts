import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';

import type { IsoDateTime } from '@/domain/ids';
import { type FatigueSet, recoveryWindowDays } from '@/domain/recovery';
import { listFatigueSetsSince } from '@/lib/database/repositories/recovery-repository';
import { listCompletedWorkoutStarts } from '@/lib/database/repositories/training-summary-repository';

export type RecoveryDataState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; sets: FatigueSet[]; workoutStarts: IsoDateTime[]; loadedAt: Date };

/** Sets and workout days of the last week. Reloads every time the screen gets focus. */
export function useRecovery() {
  const db = useSQLiteContext();
  const [state, setState] = useState<RecoveryDataState>({ status: 'loading' });

  const load = useCallback(async () => {
    const now = new Date();
    const fromIso = new Date(now.getTime() - recoveryWindowDays * 24 * 3_600_000).toISOString();
    try {
      const [sets, workoutStarts] = await Promise.all([
        listFatigueSetsSince(db, fromIso),
        listCompletedWorkoutStarts(db, fromIso),
      ]);
      setState({ status: 'ready', sets, workoutStarts, loadedAt: now });
    } catch (error: unknown) {
      console.error('Failed to load recovery', error);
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
