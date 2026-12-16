import { toProfile } from './profile-repository';

describe('toProfile', () => {
  it('maps the stored row', () => {
    expect(
      toProfile({
        display_name: 'Leyre',
        training_level: 'advanced',
        weekly_goal: 4,
        language: 'es',
        weight_unit: 'lb',
      }),
    ).toEqual({
      displayName: 'Leyre',
      trainingLevel: 'advanced',
      weeklyGoal: 4,
      language: 'es',
      weightUnit: 'lb',
    });
  });
});
