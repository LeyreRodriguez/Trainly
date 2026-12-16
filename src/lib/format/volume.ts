import type { WeightUnit } from '@/domain/profile';

import { toDisplayWeight } from './weight';

/**
 * Formats a training volume (stored in kg). In kg: "850 kg" below a tonne, "12,4 t" above.
 * In lb: "1.874 lb" below 10 000, "27,3k lb" above.
 */
export function formatVolume(volumeKg: number, locale: string, unit: WeightUnit = 'kg'): string {
  const whole = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
  const oneDecimal = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  if (unit === 'lb') {
    const pounds = toDisplayWeight(volumeKg, 'lb');
    return pounds < 10_000
      ? `${whole.format(pounds)} lb`
      : `${oneDecimal.format(pounds / 1000)}k lb`;
  }
  if (volumeKg < 1000) {
    return `${whole.format(volumeKg)} kg`;
  }
  return `${oneDecimal.format(volumeKg / 1000)} t`;
}
