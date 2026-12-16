import { toRoutine, type RoutineExerciseRow, type RoutineRow } from './routine-repository';

const routineRow: RoutineRow = {
  id: 'routine-1',
  name: 'Pierna A',
  created_at: '2026-12-11T18:00:00.000Z',
  updated_at: '2026-12-14T09:30:00.000Z',
  archived_at: null,
};

const squatRow: RoutineExerciseRow = {
  id: 'routine-exercise-squat',
  routine_id: 'routine-1',
  exercise_id: 'catalog-back-squat',
  position: 0,
  warmup_sets: 2,
  working_sets: 3,
  target_reps_min: 6,
  target_reps_max: 8,
  target_rest_seconds: 150,
  target_duration_seconds: null,
  notes: 'Superserie: 2 con un peso, 2 con el siguiente y 2 con tu máximo',
};

const hipThrustRow: RoutineExerciseRow = {
  ...squatRow,
  id: 'routine-exercise-hip-thrust',
  exercise_id: 'catalog-hip-thrust',
  position: 1,
  notes: null,
};

describe('toRoutine', () => {
  it('maps the routine and its exercises, notes included', () => {
    expect(toRoutine(routineRow, [squatRow])).toEqual({
      id: 'routine-1',
      name: 'Pierna A',
      createdAt: '2026-12-11T18:00:00.000Z',
      updatedAt: '2026-12-14T09:30:00.000Z',
      archivedAt: null,
      exercises: [
        {
          id: 'routine-exercise-squat',
          exerciseId: 'catalog-back-squat',
          position: 0,
          warmupSets: 2,
          workingSets: 3,
          targetRepsMin: 6,
          targetRepsMax: 8,
          targetRestSeconds: 150,
          targetDurationSeconds: null,
          notes: 'Superserie: 2 con un peso, 2 con el siguiente y 2 con tu máximo',
        },
      ],
    });
  });

  it('orders the exercises by position', () => {
    const routine = toRoutine(routineRow, [hipThrustRow, squatRow]);

    expect(routine.exercises.map((exercise) => exercise.id)).toEqual([
      'routine-exercise-squat',
      'routine-exercise-hip-thrust',
    ]);
  });

  it('keeps empty notes as null', () => {
    expect(toRoutine(routineRow, [hipThrustRow]).exercises[0].notes).toBeNull();
  });
});
