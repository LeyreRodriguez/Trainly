import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useState } from 'react';

import type { Routine } from '@/domain/routine';
import { getRoutineById } from '@/lib/database/repositories/routine-repository';

export type RoutineState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'notFound' }
  | { status: 'ready'; routine: Routine };

/** Loads one routine to edit it. Archived routines count as not found. */
export function useRoutine(routineId: string) {
  const db = useSQLiteContext();
  const [state, setState] = useState<RoutineState>({ status: 'loading' });

  const load = useCallback(async () => {
    setState({ status: 'loading' });
    try {
      const routine = await getRoutineById(db, routineId);
      setState(
        routine && routine.archivedAt === null
          ? { status: 'ready', routine }
          : { status: 'notFound' },
      );
    } catch (error: unknown) {
      console.error('Failed to load routine', error);
      setState({ status: 'error' });
    }
  }, [db, routineId]);

  useEffect(() => {
    void load();
  }, [load]);

  return { state, reload: load };
}
