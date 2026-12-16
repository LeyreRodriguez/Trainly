import type { WeightUnit } from '@/domain/profile';

/**
 * Weights are always stored in kg. These helpers convert only for showing and typing them,
 * in the unit chosen in Ajustes.
 */
export const kgPerLb = 0.45359237;

/** kg → the unit shown. */
export function toDisplayWeight(weightKg: number, unit: WeightUnit): number {
  return unit === 'kg' ? weightKg : weightKg / kgPerLb;
}

/**
 * A typed value in the shown unit → kg to store, rounded to grams so that typing
 * "135" lb and showing it again gives back "135". Invalid numbers pass through as NaN.
 */
export function fromDisplayWeight(value: number, unit: WeightUnit): number {
  if (unit === 'kg') {
    return value;
  }
  return Math.round(value * kgPerLb * 1000) / 1000;
}

/** Value for a text field: one decimal at most, "." as separator, no unit. "62.5", "135". */
export function formatWeightInput(weightKg: number, unit: WeightUnit): string {
  return String(Math.round(toDisplayWeight(weightKg, unit) * 10) / 10);
}

/** "62,5 kg" or "137,8 lb", with the locale's separator. */
export function formatWeight(weightKg: number, locale: string, unit: WeightUnit = 'kg'): string {
  const value = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(
    toDisplayWeight(weightKg, unit),
  );
  return `${value} ${unit}`;
}
