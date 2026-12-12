import { pickRoutineCover } from './routine-cover';

describe('pickRoutineCover', () => {
  it('picks the category with more than half of the exercises', () => {
    expect(pickRoutineCover(['chest', 'shoulders', 'triceps', 'back'])).toBe('chest');
    expect(pickRoutineCover(['back', 'biceps'])).toBe('back');
    expect(pickRoutineCover(['quads', 'hamstrings', 'glutes', 'core'])).toBe('legs');
  });

  it('is full body when no category has more than half', () => {
    expect(pickRoutineCover(['chest', 'back', 'quads'])).toBe('fullBody');
    expect(pickRoutineCover(['quads', 'quads', 'core', 'core'])).toBe('fullBody');
  });

  it('is full body on a tie', () => {
    expect(pickRoutineCover(['chest', 'back'])).toBe('fullBody');
  });

  it('is full body without exercises or with only core', () => {
    expect(pickRoutineCover([])).toBe('fullBody');
    expect(pickRoutineCover(['core'])).toBe('fullBody');
  });
});
