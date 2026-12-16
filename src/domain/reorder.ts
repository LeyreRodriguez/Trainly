/** Up (-1) or down (+1) one place. */
export type MoveDirection = -1 | 1;

/**
 * Returns a copy of the list with the item at `index` swapped with its neighbour.
 * Returns null when it can't move that way (first item up, last item down, bad index).
 */
export function moveItem<T>(
  items: readonly T[],
  index: number,
  direction: MoveDirection,
): T[] | null {
  const target = index + direction;
  if (index < 0 || index >= items.length || target < 0 || target >= items.length) {
    return null;
  }
  const moved = [...items];
  [moved[index], moved[target]] = [moved[target], moved[index]];
  return moved;
}
