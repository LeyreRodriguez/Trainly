import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';

import type { Routine } from '@/domain/routine';
import { listActiveRoutines } from '@/lib/database/repositories/routine-repository';

export type RoutinesState =
  { status: 'loading' } | { status: 'error' } | { status: 'success'; routines: Routine[] };

export function useRoutines(): RoutinesState {
  const db = useSQLiteContext();
  const [state, setState] = useState<RoutinesState>({ status: 'loading' });

  useFocusEffect(
    useCallback(() => {
      let isActive = true;
      listActiveRoutines(db)
        .then((routines) => {
          if (isActive) {
            setState({ status: 'success', routines });
          }
        })
        .catch((error: unknown) => {
          console.error('Failed to load routines', error);
          if (isActive) {
            setState({ status: 'error' });
          }
        });
      return () => {
        isActive = false;
      };
    }, [db]),
  );

  return state;
}
