/** Rate of perceived exertion, from 6 to 10 in 0.5 steps. */
export const rpeValues = [6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10] as const;
export type Rpe = (typeof rpeValues)[number];

export function isRpe(value: number): value is Rpe {
  return rpeValues.some((rpe) => rpe === value);
}
