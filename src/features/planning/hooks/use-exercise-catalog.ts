import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';

import type { Exercise } from '@/domain/exercise';
import { listActiveExercises } from '@/lib/database/repositories/exercise-repository';

export type ExerciseCatalogState =
  { status: 'loading' } | { status: 'error' } | { status: 'success'; exercises: Exercise[] };

export function useExerciseCatalog(): ExerciseCatalogState {
  const db = useSQLiteContext();
  const [state, setState] = useState<ExerciseCatalogState>({ status: 'loading' });

  useEffect(() => {
    let isActive = true;
    listActiveExercises(db)
      .then((exercises) => {
        if (isActive) {
          setState({ status: 'success', exercises });
        }
      })
      .catch((error: unknown) => {
        console.error('Failed to load exercise catalog', error);
        if (isActive) {
          setState({ status: 'error' });
        }
      });
    return () => {
      isActive = false;
    };
  }, [db]);

  return state;
}
