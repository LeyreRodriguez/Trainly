import type { Routine } from '@/domain/routine';
import { pickRoutineCover, type RoutineCover } from '@/domain/routine-cover';

import { useExerciseCatalog } from './use-exercise-catalog';

/** Returns a function that picks each routine's cover. Loads the exercise catalog once. */
export function useRoutineCovers(): (routine: Routine) => RoutineCover {
  const catalog = useExerciseCatalog();
  const groupById = new Map(
    catalog.status === 'success'
      ? [...catalog.byId.values()].map((exercise) => [exercise.id, exercise.primaryMuscleGroup])
      : [],
  );

  return (routine) =>
    pickRoutineCover(
      routine.exercises.flatMap((exercise) => {
        const group = groupById.get(exercise.exerciseId);
        return group ? [group] : [];
      }),
    );
}
