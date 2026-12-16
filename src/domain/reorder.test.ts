import { moveItem } from './reorder';

describe('moveItem', () => {
  const items = ['a', 'b', 'c'];

  it('moves an item up or down one place without changing the original', () => {
    expect(moveItem(items, 1, -1)).toEqual(['b', 'a', 'c']);
    expect(moveItem(items, 1, 1)).toEqual(['a', 'c', 'b']);
    expect(items).toEqual(['a', 'b', 'c']);
  });

  it('cannot move past the ends', () => {
    expect(moveItem(items, 0, -1)).toBeNull();
    expect(moveItem(items, 2, 1)).toBeNull();
    expect(moveItem(items, 5, -1)).toBeNull();
    expect(moveItem([], 0, 1)).toBeNull();
  });
});
