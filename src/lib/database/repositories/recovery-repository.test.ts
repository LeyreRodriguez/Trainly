import { toFatigueSet } from './recovery-repository';

describe('toFatigueSet', () => {
  it('maps a row with its muscle group and RPE', () => {
    expect(
      toFatigueSet({
        primary_muscle_group: 'chest',
        completed_at: '2026-12-16T10:00:00Z',
        rpe: 8.5,
      }),
    ).toEqual({ muscleGroup: 'chest', completedAt: '2026-12-16T10:00:00Z', rpe: 8.5 });
  });

  it('drops an RPE outside the scale', () => {
    expect(
      toFatigueSet({ primary_muscle_group: 'back', completed_at: '2026-12-16T10:00:00Z', rpe: 3 })
        .rpe,
    ).toBeNull();
  });
});
