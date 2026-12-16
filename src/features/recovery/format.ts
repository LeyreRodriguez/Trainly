import type { TFunction } from 'i18next';

import type { IsoDateTime } from '@/domain/ids';
import type { RecoveryLevel } from '@/domain/recovery';
import type { ThemeColor } from '@/constants/theme';

/** "hace 20 h" under a day, "hace 2 días" after. */
export function formatTrainedAgo(lastTrainedAt: IsoDateTime, now: Date, t: TFunction): string {
  const hours = Math.floor((now.getTime() - Date.parse(lastTrainedAt)) / 3_600_000);
  if (hours < 1) {
    return t('recovery.lessThanAnHourAgo');
  }
  if (hours < 24) {
    return t('recovery.hoursAgo', { count: hours });
  }
  return t('recovery.daysAgo', { count: Math.floor(hours / 24) });
}

export const levelColor: Record<RecoveryLevel, ThemeColor> = {
  optimal: 'accent',
  moderate: 'warning',
  high: 'danger',
};
