import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useRef, useState } from 'react';

import type { Exercise } from '@/domain/exercise';
import type { MoveDirection } from '@/domain/reorder';
import { createId, nowIso } from '@/domain/ids';
import type { Routine } from '@/domain/routine';
import {
  diffSessionAgainstRoutine,
  type RoutineChanges,
  sessionToRoutineDraft,
} from '@/domain/routine-from-session';
import { updateRoutine } from '@/domain/routine-rules';
import {
  addSessionExercise,
  addSessionSet,
  moveSessionExercise,
  setSessionExerciseNotes,
  setSessionExerciseRest,
  removeSessionExercise,
  removeSessionSet,
  type SessionEditError,
  type SessionEditResult,
} from '@/domain/session-editing';
import type { SetKind, WorkoutSession, WorkoutSet } from '@/domain/workout-session';
import {
  completeDurationSet,
  completeSet,
  discardSession,
  finishSession,
  recordRest,
  replaceSet,
  type SetInput,
  type SetValidationError,
  startSessionFromRoutine,
} from '@/domain/workout-session-rules';
import { getExercisesByIds } from '@/lib/database/repositories/exercise-repository';
import {
  archiveRoutine,
  getRoutineById,
  listActiveRoutines,
  saveRoutine,
} from '@/lib/database/repositories/routine-repository';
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

export type EditWorkoutError = SessionEditError | 'saveFailed';

/** A finished workout whose structure differs from its routine: the user can save it there. */
export type RoutineUpdateOffer = {
  routine: Routine;
  session: WorkoutSession;
  changes: RoutineChanges;
};

export type RestTimerState = {
  sessionExerciseId: string;
  setId: string;
  startedAt: number;
  targetSeconds: number;
};

export function useWorkoutSession() {
  const db = useSQLiteContext();
  const [state, setState] = useState<WorkoutState>({ status: 'loading' });
  const [rest, setRest] = useState<RestTimerState | null>(null);
  const isBusyRef = useRef(false);

  // ---------- Loading ----------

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

  // ---------- Start ----------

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

  /** Archives a routine from the list and reloads it. Returns false when it couldn't. */
  async function deleteRoutine(routine: Routine): Promise<boolean> {
    try {
      await archiveRoutine(db, routine.id, nowIso());
    } catch (error: unknown) {
      console.error('Failed to delete routine', error);
      return false;
    }
    await load();
    return true;
  }

  // ---------- Rest timer ----------

  /** Stops the current rest and saves the real rest time on the set that started it. */
  async function endRest(): Promise<void> {
    const currentRest = rest;
    setRest(null);
    if (!currentRest || state.status !== 'active') {
      return;
    }
    const exercise = state.session.exercises.find(
      (candidate) => candidate.id === currentRest.sessionExerciseId,
    );
    const restedSet = exercise?.sets.find((candidate) => candidate.id === currentRest.setId);
    if (!restedSet || restedSet.status !== 'completed') {
      return;
    }
    const updatedSet = recordRest(restedSet, (Date.now() - currentRest.startedAt) / 1000);
    try {
      await saveSet(db, currentRest.sessionExerciseId, updatedSet);
      setState((current) =>
        current.status === 'active'
          ? {
              status: 'active',
              session: replaceSet(current.session, currentRest.sessionExerciseId, updatedSet),
            }
          : current,
      );
    } catch (error: unknown) {
      console.error('Failed to save rest time', error);
    }
  }

  function adjustRest(deltaSeconds: number): void {
    setRest((current) =>
      current
        ? { ...current, targetSeconds: Math.max(0, current.targetSeconds + deltaSeconds) }
        : current,
    );
  }

  // ---------- Sets ----------

  async function logSet(
    sessionExerciseId: string,
    set: WorkoutSet,
    input: SetInput,
  ): Promise<LogSetError | null> {
    const result = completeSet(set, input, nowIso());
    if (!result.ok) {
      return result.error;
    }

    // A new set ends the previous rest (editing an already completed set doesn't).
    const isNewCompletion = set.status === 'pending';
    if (isNewCompletion) {
      await endRest();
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

    // After a new working set, start the rest timer with the planned rest.
    if (isNewCompletion && result.set.kind === 'working' && state.status === 'active') {
      const exercise = state.session.exercises.find(
        (candidate) => candidate.id === sessionExerciseId,
      );
      if (exercise) {
        setRest({
          sessionExerciseId,
          setId: result.set.id,
          startedAt: Date.now(),
          targetSeconds: exercise.targetRestSeconds,
        });
      }
    }
    return null;
  }

  /** Logs a cardio set. Cardio doesn't start the rest timer. */
  async function logDuration(
    sessionExerciseId: string,
    set: WorkoutSet,
    minutes: number,
  ): Promise<LogSetError | null> {
    const result = completeDurationSet(set, minutes, nowIso());
    if (!result.ok) {
      return result.error;
    }
    if (set.status === 'pending') {
      await endRest();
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

  // ---------- Editing today's workout (the routine is not touched) ----------

  /** Saves the edited session and shows it. Returns null when it worked. */
  async function applyEdit(result: SessionEditResult): Promise<EditWorkoutError | null> {
    if (!result.ok) {
      return result.error;
    }
    try {
      await saveSession(db, result.session);
    } catch (error: unknown) {
      console.error('Failed to save workout changes', error);
      return 'saveFailed';
    }
    setState((current) =>
      current.status === 'active' ? { status: 'active', session: result.session } : current,
    );
    return null;
  }

  async function addSet(
    sessionExerciseId: string,
    kind: SetKind,
  ): Promise<EditWorkoutError | null> {
    if (state.status !== 'active') {
      return null;
    }
    return applyEdit({
      ok: true,
      session: addSessionSet(state.session, sessionExerciseId, kind, createId),
    });
  }

  async function removeSet(
    sessionExerciseId: string,
    setId: string,
  ): Promise<EditWorkoutError | null> {
    if (state.status !== 'active') {
      return null;
    }
    return applyEdit(removeSessionSet(state.session, sessionExerciseId, setId));
  }

  async function addExercise(exercise: Exercise): Promise<EditWorkoutError | null> {
    if (state.status !== 'active') {
      return null;
    }
    return applyEdit({ ok: true, session: addSessionExercise(state.session, exercise, createId) });
  }

  async function removeExercise(sessionExerciseId: string): Promise<EditWorkoutError | null> {
    if (state.status !== 'active') {
      return null;
    }
    return applyEdit(removeSessionExercise(state.session, sessionExerciseId));
  }

  async function moveExercise(
    sessionExerciseId: string,
    direction: MoveDirection,
  ): Promise<EditWorkoutError | null> {
    if (state.status !== 'active') {
      return null;
    }
    return applyEdit(moveSessionExercise(state.session, sessionExerciseId, direction));
  }

  /** Changes an exercise's rest for today; a rest already running for it follows the change. */
  async function changeRest(
    sessionExerciseId: string,
    restSeconds: number,
  ): Promise<EditWorkoutError | null> {
    if (state.status !== 'active') {
      return null;
    }
    const error = await applyEdit(
      setSessionExerciseRest(state.session, sessionExerciseId, restSeconds),
    );
    if (!error) {
      setRest((current) =>
        current?.sessionExerciseId === sessionExerciseId
          ? { ...current, targetSeconds: restSeconds }
          : current,
      );
    }
    return error;
  }

  async function changeNotes(
    sessionExerciseId: string,
    notes: string,
  ): Promise<EditWorkoutError | null> {
    if (state.status !== 'active') {
      return null;
    }
    return applyEdit(setSessionExerciseNotes(state.session, sessionExerciseId, notes));
  }

  // ---------- Finish ----------

  /**
   * Finishes the workout. When today's structure differs from the routine (and the routine
   * still exists), returns an offer to save those changes in it.
   */
  async function finish(): Promise<RoutineUpdateOffer | null> {
    if (state.status !== 'active' || isBusyRef.current) {
      return null;
    }
    isBusyRef.current = true;
    setRest(null);
    const session = state.session;
    try {
      await saveSession(db, finishSession(session, nowIso()));
      await load();
    } catch (error: unknown) {
      console.error('Failed to finish workout', error);
      setState({ status: 'error' });
      return null;
    } finally {
      isBusyRef.current = false;
    }
    return findRoutineUpdate(session);
  }

  /** Drops the workout without saving it to the history. */
  async function discard(): Promise<void> {
    if (state.status !== 'active' || isBusyRef.current) {
      return;
    }
    isBusyRef.current = true;
    setRest(null);
    try {
      await saveSession(db, discardSession(state.session, nowIso()));
      await load();
    } catch (error: unknown) {
      console.error('Failed to discard workout', error);
      setState({ status: 'error' });
    } finally {
      isBusyRef.current = false;
    }
  }

  /** The workout is already saved: if this fails we simply don't ask. */
  async function findRoutineUpdate(session: WorkoutSession): Promise<RoutineUpdateOffer | null> {
    try {
      const routine = await getRoutineById(db, session.routineId);
      if (!routine || routine.archivedAt !== null) {
        return null;
      }
      const changes = diffSessionAgainstRoutine(routine, session);
      return changes ? { routine, session, changes } : null;
    } catch (error: unknown) {
      console.error('Failed to compare workout with routine', error);
      return null;
    }
  }

  /** Saves today's structure in the routine. Returns false when it couldn't. */
  async function saveToRoutine({ routine, session }: RoutineUpdateOffer): Promise<boolean> {
    const result = updateRoutine(routine, sessionToRoutineDraft(routine, session), {
      createId,
      now: nowIso,
    });
    if (!result.ok) {
      console.error('Workout structure is not a valid routine', result.error);
      return false;
    }
    try {
      await saveRoutine(db, result.routine);
      return true;
    } catch (error: unknown) {
      console.error('Failed to update routine', error);
      return false;
    }
  }

  return {
    state,
    rest,
    start,
    deleteRoutine,
    logSet,
    logDuration,
    adjustRest,
    skipRest: endRest,
    addSet,
    removeSet,
    addExercise,
    removeExercise,
    moveExercise,
    changeRest,
    changeNotes,
    finish,
    discard,
    saveToRoutine,
    reload: load,
  };
}
