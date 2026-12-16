import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useRef, useState } from 'react';

import type { Exercise } from '@/domain/exercise';
import { listAllExercises } from '@/lib/database/repositories/exercise-repository';

export type ExerciseCatalogState =
  | { status: 'loading' }
  | { status: 'error' }
  | {
      status: 'success';
      /** Active exercises, the ones offered in lists. */
      exercises: Exercise[];
      /** Every exercise by id, archived ones too, to show names in routines. */
      byId: ReadonlyMap<string, Exercise>;
    };

/** Active exercises (catalog and your own). `reload` fetches them again after a change. */
export function useExerciseCatalog(): ExerciseCatalogState & { reload: () => Promise<void> } {
  const db = useSQLiteContext();
  const [state, setState] = useState<ExerciseCatalogState>({ status: 'loading' });
  const isMountedRef = useRef(true);

  const reload = useCallback(async () => {
    try {
      const all = await listAllExercises(db);
      if (isMountedRef.current) {
        setState({
          status: 'success',
          exercises: all.filter((exercise) => exercise.archivedAt === null),
          byId: new Map(all.map((exercise) => [exercise.id, exercise])),
        });
      }
    } catch (error: unknown) {
      console.error('Failed to load exercise catalog', error);
      if (isMountedRef.current) {
        setState({ status: 'error' });
      }
    }
  }, [db]);

  useEffect(() => {
    isMountedRef.current = true;
    void reload();
    return () => {
      isMountedRef.current = false;
    };
  }, [reload]);

  return { ...state, reload };
}
