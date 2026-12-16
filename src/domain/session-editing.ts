import type { Exercise } from './exercise';
import type { Id } from './ids';
import { type MoveDirection, moveItem } from './reorder';
import {
  defaultDurationExercise,
  defaultRoutineExercise,
  maxExerciseNotesLength,
  normalizeExerciseNotes,
} from './routine-rules';
import { maxWarmupSets, maxWorkingSets } from './routine-sets';
import type { SessionExercise, SetKind, WorkoutSession, WorkoutSet } from './workout-session';

/** Why a change to today's workout was refused. */
export type SessionEditError =
  /** Sets already logged are history: they are never removed. */
  | 'setCompleted'
  /** An exercise keeps at least one working set; to drop it, remove the exercise. */
  | 'lastWorkingSet'
  /** An exercise with logged sets can't be removed. */
  | 'exerciseHasCompletedSets'
  /** Rest must be whole seconds between 0 and 10 minutes. */
  | 'invalidRest'
  /** Same limit as the routine editor's details. */
  | 'notesTooLong'
  /** A workout keeps at least one exercise. */
  | 'lastExercise'
  | 'notFound';

export type SessionEditResult =
  { ok: true; session: WorkoutSession } | { ok: false; error: SessionEditError };

/** Positions always go 0, 1, 2… in list order. */
function renumber<T extends { position: number }>(items: readonly T[]): T[] {
  return items.map((item, position) => ({ ...item, position }));
}

function updateExercise(
  session: WorkoutSession,
  sessionExerciseId: Id,
  update: (exercise: SessionExercise) => SessionExercise,
): WorkoutSession {
  return {
    ...session,
    exercises: session.exercises.map((exercise) =>
      exercise.id === sessionExerciseId ? update(exercise) : exercise,
    ),
  };
}

const maxSets: Record<SetKind, number> = { warmup: maxWarmupSets, working: maxWorkingSets };

/** Same limits as the routine editor. */
export function canAddSessionSet(exercise: SessionExercise, kind: SetKind): boolean {
  if (exercise.tracking === 'duration' && kind === 'warmup') {
    return false;
  }
  return exercise.sets.filter((set) => set.kind === kind).length < maxSets[kind];
}

/**
 * Adds a pending set (or returns the session unchanged at the limit).
 * Warm-ups go right after the last warm-up (before the working sets); working sets go at the end.
 */
export function addSessionSet(
  session: WorkoutSession,
  sessionExerciseId: Id,
  kind: SetKind,
  createId: () => Id,
): WorkoutSession {
  return updateExercise(session, sessionExerciseId, (exercise) => {
    if (!canAddSessionSet(exercise, kind)) {
      return exercise;
    }
    const newSet: WorkoutSet = { id: createId(), position: 0, kind, status: 'pending' };
    const warmups = exercise.sets.filter((set) => set.kind === 'warmup');
    const working = exercise.sets.filter((set) => set.kind === 'working');
    const sets =
      kind === 'warmup' ? [...warmups, newSet, ...working] : [...warmups, ...working, newSet];
    return { ...exercise, sets: renumber(sets) };
  });
}

/** Whether a set can be removed from today's workout. Used by the rules and by the screen. */
export function canRemoveSessionSet(
  exercise: SessionExercise,
  set: WorkoutSet,
): SessionEditError | null {
  if (set.status === 'completed') {
    return 'setCompleted';
  }
  const workingCount = exercise.sets.filter((candidate) => candidate.kind === 'working').length;
  if (set.kind === 'working' && workingCount <= 1) {
    return 'lastWorkingSet';
  }
  return null;
}

export function removeSessionSet(
  session: WorkoutSession,
  sessionExerciseId: Id,
  setId: Id,
): SessionEditResult {
  const exercise = session.exercises.find((candidate) => candidate.id === sessionExerciseId);
  const set = exercise?.sets.find((candidate) => candidate.id === setId);
  if (!exercise || !set) {
    return { ok: false, error: 'notFound' };
  }
  const error = canRemoveSessionSet(exercise, set);
  if (error) {
    return { ok: false, error };
  }
  return {
    ok: true,
    session: updateExercise(session, sessionExerciseId, (current) => ({
      ...current,
      sets: renumber(current.sets.filter((candidate) => candidate.id !== setId)),
    })),
  };
}

/** Adds an exercise at the end of today's workout, with the same defaults as the routine editor. */
export function addSessionExercise(
  session: WorkoutSession,
  exercise: Exercise,
  createId: () => Id,
): WorkoutSession {
  const {
    warmupSets,
    workingSets,
    targetRepsMin,
    targetRepsMax,
    targetRestSeconds,
    targetDurationSeconds,
  } = exercise.tracking === 'duration' ? defaultDurationExercise : defaultRoutineExercise;
  const kinds: SetKind[] = [
    ...Array<SetKind>(warmupSets).fill('warmup'),
    ...Array<SetKind>(workingSets).fill('working'),
  ];
  const newExercise: SessionExercise = {
    id: createId(),
    exerciseId: exercise.id,
    exerciseName: exercise.name,
    position: session.exercises.length,
    targetRepsMin,
    targetRepsMax,
    targetRestSeconds,
    tracking: exercise.tracking,
    targetDurationSeconds,
    notes: null,
    sets: kinds.map((kind, position) => ({ id: createId(), position, kind, status: 'pending' })),
  };
  return { ...session, exercises: [...session.exercises, newExercise] };
}

export function canRemoveSessionExercise(
  session: WorkoutSession,
  exercise: SessionExercise,
): SessionEditError | null {
  if (exercise.sets.some((set) => set.status === 'completed')) {
    return 'exerciseHasCompletedSets';
  }
  if (session.exercises.length <= 1) {
    return 'lastExercise';
  }
  return null;
}

export function removeSessionExercise(
  session: WorkoutSession,
  sessionExerciseId: Id,
): SessionEditResult {
  const exercise = session.exercises.find((candidate) => candidate.id === sessionExerciseId);
  if (!exercise) {
    return { ok: false, error: 'notFound' };
  }
  const error = canRemoveSessionExercise(session, exercise);
  if (error) {
    return { ok: false, error };
  }
  return {
    ok: true,
    session: {
      ...session,
      exercises: renumber(
        session.exercises.filter((candidate) => candidate.id !== sessionExerciseId),
      ),
    },
  };
}

/** Moves an exercise of today's workout one place up or down. Logged sets go with it. */
export function moveSessionExercise(
  session: WorkoutSession,
  sessionExerciseId: Id,
  direction: MoveDirection,
): SessionEditResult {
  const ordered = [...session.exercises].sort((first, second) => first.position - second.position);
  const index = ordered.findIndex((candidate) => candidate.id === sessionExerciseId);
  const moved = index === -1 ? null : moveItem(ordered, index, direction);
  if (!moved) {
    return { ok: false, error: 'notFound' };
  }
  return { ok: true, session: { ...session, exercises: renumber(moved) } };
}

/** Longest rest that can be set for an exercise during a workout: 10 minutes. */
export const maxSessionRestSeconds = 600;

/** Changes the rest of one exercise for today. It can be saved to the routine at the end. */
export function setSessionExerciseRest(
  session: WorkoutSession,
  sessionExerciseId: Id,
  restSeconds: number,
): SessionEditResult {
  if (!session.exercises.some((candidate) => candidate.id === sessionExerciseId)) {
    return { ok: false, error: 'notFound' };
  }
  if (!Number.isInteger(restSeconds) || restSeconds < 0 || restSeconds > maxSessionRestSeconds) {
    return { ok: false, error: 'invalidRest' };
  }
  return {
    ok: true,
    session: updateExercise(session, sessionExerciseId, (exercise) => ({
      ...exercise,
      targetRestSeconds: restSeconds,
    })),
  };
}

/**
 * Changes an exercise's details (superset, tempo, machine setting…) for today, with the
 * routine editor's rules. It can be saved to the routine at the end.
 */
export function setSessionExerciseNotes(
  session: WorkoutSession,
  sessionExerciseId: Id,
  notes: string,
): SessionEditResult {
  if (!session.exercises.some((candidate) => candidate.id === sessionExerciseId)) {
    return { ok: false, error: 'notFound' };
  }
  const normalized = normalizeExerciseNotes(notes);
  if (normalized !== null && normalized.length > maxExerciseNotesLength) {
    return { ok: false, error: 'notesTooLong' };
  }
  return {
    ok: true,
    session: updateExercise(session, sessionExerciseId, (exercise) => ({
      ...exercise,
      notes: normalized,
    })),
  };
}
