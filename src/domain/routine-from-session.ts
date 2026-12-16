import type { ExerciseName } from './exercise';
import type { Routine, RoutineExercise } from './routine';
import { routineToDraft, type RoutineDraft, type RoutineExerciseDraft } from './routine-rules';
import type { SessionExercise, SetKind, WorkoutSession } from './workout-session';

/** How a kept exercise's set counts changed (positive = more sets than the routine). */
export type SetCountChange = {
  exerciseName: ExerciseName;
  warmupDelta: number;
  workingDelta: number;
};

/** What today's workout changed compared with its routine. */
export type RoutineChanges = {
  addedExercises: number;
  removedExercises: number;
  /** The exercises kept from the routine are in a different order. */
  reordered: boolean;
  setChanges: SetCountChange[];
};

function countSets(exercise: SessionExercise, kind: SetKind): number {
  return exercise.sets.filter((set) => set.kind === kind).length;
}

/**
 * Pairs each session exercise with the routine exercise of the same catalog exercise.
 * New exercises (added during the workout) are paired with null.
 */
function matchExercises(
  routine: Routine,
  session: WorkoutSession,
): { sessionExercise: SessionExercise; routineExercise: RoutineExercise | null }[] {
  const unmatched = [...routine.exercises];
  return [...session.exercises]
    .sort((first, second) => first.position - second.position)
    .map((sessionExercise) => {
      const index = unmatched.findIndex(
        (candidate) => candidate.exerciseId === sessionExercise.exerciseId,
      );
      const [routineExercise] = index === -1 ? [null] : unmatched.splice(index, 1);
      return { sessionExercise, routineExercise };
    });
}

/**
 * The routine as it would look with today's structure: same exercises, order and set counts
 * (pending sets the user kept count too). Kept exercises keep their id, reps, rest and details;
 * new ones take the targets they had in the workout.
 */
export function sessionToRoutineDraft(routine: Routine, session: WorkoutSession): RoutineDraft {
  return {
    name: routine.name,
    exercises: matchExercises(routine, session).map(
      ({ sessionExercise, routineExercise }): RoutineExerciseDraft => {
        const counts = {
          warmupSets: countSets(sessionExercise, 'warmup'),
          workingSets: countSets(sessionExercise, 'working'),
        };
        if (routineExercise) {
          return {
            id: routineExercise.id,
            exerciseId: routineExercise.exerciseId,
            ...counts,
            targetRepsMin: routineExercise.targetRepsMin,
            targetRepsMax: routineExercise.targetRepsMax,
            targetRestSeconds: routineExercise.targetRestSeconds,
            targetDurationSeconds: routineExercise.targetDurationSeconds,
            notes: routineExercise.notes ?? '',
          };
        }
        return {
          exerciseId: sessionExercise.exerciseId,
          ...counts,
          targetRepsMin: sessionExercise.targetRepsMin,
          targetRepsMax: sessionExercise.targetRepsMax,
          targetRestSeconds: sessionExercise.targetRestSeconds,
          targetDurationSeconds: sessionExercise.targetDurationSeconds,
          notes: sessionExercise.notes ?? '',
        };
      },
    ),
  };
}

/** Compares today's workout with its routine. Returns null when the structure is the same. */
export function diffSessionAgainstRoutine(
  routine: Routine,
  session: WorkoutSession,
): RoutineChanges | null {
  const pairs = matchExercises(routine, session);
  const kept = pairs.filter((pair) => pair.routineExercise !== null);

  const keptRoutineIds = new Set(kept.map((pair) => pair.routineExercise?.id));
  const routineOrder = routineToDraft(routine)
    .exercises.filter((exercise) => keptRoutineIds.has(exercise.id))
    .map((exercise) => exercise.id);
  const sessionOrder = kept.map((pair) => pair.routineExercise?.id);

  const setChanges: SetCountChange[] = [];
  for (const { sessionExercise, routineExercise } of kept) {
    if (!routineExercise) {
      continue;
    }
    const warmupDelta = countSets(sessionExercise, 'warmup') - routineExercise.warmupSets;
    const workingDelta = countSets(sessionExercise, 'working') - routineExercise.workingSets;
    if (warmupDelta !== 0 || workingDelta !== 0) {
      setChanges.push({ exerciseName: sessionExercise.exerciseName, warmupDelta, workingDelta });
    }
  }

  const changes: RoutineChanges = {
    addedExercises: pairs.length - kept.length,
    removedExercises: routine.exercises.length - kept.length,
    reordered: routineOrder.some((id, index) => id !== sessionOrder[index]),
    setChanges,
  };
  const hasChanges =
    changes.addedExercises > 0 ||
    changes.removedExercises > 0 ||
    changes.reordered ||
    changes.setChanges.length > 0;
  return hasChanges ? changes : null;
}
