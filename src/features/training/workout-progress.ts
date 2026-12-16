import type { SessionExercise, WorkoutSession } from '@/domain/workout-session';

/** Working sets logged out of planned, for an exercise of today's workout. */
export function exerciseCompletion(exercise: SessionExercise): {
  done: number;
  total: number;
  isComplete: boolean;
} {
  const working = exercise.sets.filter((set) => set.kind === 'working');
  const done = working.filter((set) => set.status === 'completed').length;
  return { done, total: working.length, isComplete: working.length > 0 && done === working.length };
}

/**
 * Where the carousel should go after the exercise at `fromIndex` is finished: the next
 * unfinished one after it, then any unfinished one before it; null when all are done.
 */
export function nextUnfinishedIndex(session: WorkoutSession, fromIndex: number): number | null {
  const count = session.exercises.length;
  for (let step = 1; step < count; step++) {
    const index = (fromIndex + step) % count;
    if (!exerciseCompletion(session.exercises[index]).isComplete) {
      return index;
    }
  }
  return null;
}

/** First exercise with sets left, so a resumed workout opens where you left it. */
export function firstUnfinishedIndex(session: WorkoutSession): number {
  const index = session.exercises.findIndex((exercise) => !exerciseCompletion(exercise).isComplete);
  return index === -1 ? 0 : index;
}
