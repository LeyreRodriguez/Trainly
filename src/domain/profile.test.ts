import {
  defaultProfile,
  initials,
  maxDisplayNameLength,
  normalizeDisplayName,
  updateProfile,
  weeklyGoalProgress,
} from './profile';

describe('updateProfile', () => {
  it('applies changes and cleans the name', () => {
    expect(updateProfile(defaultProfile, { displayName: '  Leyre  ', weeklyGoal: 4 })).toEqual({
      ok: true,
      profile: { ...defaultProfile, displayName: 'Leyre', weeklyGoal: 4 },
    });
  });

  it('turns an empty name into no name', () => {
    const named = { ...defaultProfile, displayName: 'Leyre' };
    expect(updateProfile(named, { displayName: '   ' })).toEqual({
      ok: true,
      profile: defaultProfile,
    });
  });

  it('rejects a name over the limit', () => {
    expect(
      updateProfile(defaultProfile, { displayName: 'x'.repeat(maxDisplayNameLength + 1) }),
    ).toEqual({ ok: false, error: 'nameTooLong' });
    expect(
      updateProfile(defaultProfile, { displayName: 'x'.repeat(maxDisplayNameLength) }).ok,
    ).toBe(true);
  });

  it.each([0, 8, 2.5, Number.NaN])('rejects a weekly goal of %p', (weeklyGoal) => {
    expect(updateProfile(defaultProfile, { weeklyGoal })).toEqual({
      ok: false,
      error: 'invalidGoal',
    });
  });

  it('accepts goals from 1 to 7', () => {
    expect(updateProfile(defaultProfile, { weeklyGoal: 1 }).ok).toBe(true);
    expect(updateProfile(defaultProfile, { weeklyGoal: 7 }).ok).toBe(true);
  });
});

describe('normalizeDisplayName', () => {
  it('joins spaces and handles null', () => {
    expect(normalizeDisplayName(' Leyre   Rodríguez ')).toBe('Leyre Rodríguez');
    expect(normalizeDisplayName(null)).toBeNull();
  });
});

describe('initials', () => {
  it('takes the first and last word', () => {
    expect(initials('Leyre Rodríguez')).toBe('LR');
    expect(initials('ana maría lópez')).toBe('AL');
    expect(initials('leyre')).toBe('L');
    expect(initials('  ')).toBeNull();
    expect(initials(null)).toBeNull();
  });
});

describe('weeklyGoalProgress', () => {
  it('counts what is left and when it is reached', () => {
    expect(weeklyGoalProgress(2, 3)).toEqual({ done: 2, goal: 3, remaining: 1, reached: false });
    expect(weeklyGoalProgress(3, 3)).toMatchObject({ remaining: 0, reached: true });
    expect(weeklyGoalProgress(5, 3)).toMatchObject({ remaining: 0, reached: true });
    expect(weeklyGoalProgress(0, 4)).toMatchObject({ remaining: 4, reached: false });
  });
});
