import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useRef, useState } from 'react';

import { createId, nowIso } from '@/domain/ids';
import type { Routine } from '@/domain/routine';
import type { WorkoutSession, WorkoutSet } from '@/domain/workout-session';
import {
  completeSet,
  finishSession,
  replaceSet,
  type SetInput,
  type SetValidationError,
  startSessionFromRoutine,
} from '@/domain/workout-session-rules';
import { getExercisesByIds } from '@/lib/database/repositories/exercise-repository';
import { listActiveRoutines } from '@/lib/database/repositories/routine-repository';
import {
  getInProgressSession,
  saveSession,
  saveSet,
} from '@/lib/database/repositories/workout-session-repository';

export type WorkoutState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'idle'; routines: Routine[] }
  | { status: 'active'; session: WorkoutSession };

export type LogSetError = SetValidationError | 'saveFailed';

export function useWorkoutSession() {
  const db = useSQLiteContext();
  const [state, setState] = useState<WorkoutState>({ status: 'loading' });
  const isBusyRef = useRef(false);
  const load = useCallback(async () => {
    try {
      const session = await getInProgressSession(db);
      if (session) {
        setState({ status: 'active', session });
        return;
      }
      setState({ status: 'idle', routines: await listActiveRoutines(db) });
    } catch (error: unknown) {
      console.error('Failed to load workout', error);
      setState({ status: 'error' });
    }
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  async function start(routine: Routine): Promise<void> {
    if (isBusyRef.current) {
      return;
    }
    isBusyRef.current = true;
    try {
      const exercisesById = await getExercisesByIds(
        db,
        routine.exercises.map((exercise) => exercise.exerciseId),
      );
      const session = startSessionFromRoutine(routine, exercisesById, { createId, now: nowIso });
      await saveSession(db, session);
      setState({ status: 'active', session });
    } catch (error: unknown) {
      console.error('Failed to start workout', error);
      setState({ status: 'error' });
    } finally {
      isBusyRef.current = false;
    }
  }

  async function logSet(
    sessionExerciseId: string,
    set: WorkoutSet,
    input: SetInput,
  ): Promise<LogSetError | null> {
    const result = completeSet(set, input, nowIso());
    if (!result.ok) {
      return result.error;
    }
    try {
      await saveSet(db, sessionExerciseId, result.set);
    } catch (error: unknown) {
      console.error('Failed to save set', error);
      return 'saveFailed';
    }
    setState((current) =>
      current.status === 'active'
        ? { status: 'active', session: replaceSet(current.session, sessionExerciseId, result.set) }
        : current,
    );
    return null;
  }

  async function finish(): Promise<void> {
    if (state.status !== 'active' || isBusyRef.current) {
      return;
    }
    isBusyRef.current = true;

    try {
      await saveSession(db, finishSession(state.session, nowIso()));
      await load();
    } catch (error: unknown) {
      console.error('Failed to finish workout', error);
      setState({ status: 'error' });
    } finally {
      isBusyRef.current = false;
    }
  }

  return { state, start, logSet, finish, reload: load };
}
