import type { TFunction } from 'i18next';

/** "1 h 5 min" or "45 min". */
export function formatTrainedTime(seconds: number, t: TFunction): string {
  const totalMinutes = Math.round(seconds / 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return hours > 0 ? t('home.hoursMinutes', { hours, minutes }) : t('home.minutes', { minutes });
}

/** "15 dic." in Spanish, "Dec 15" in English. */
export function formatShortDate(date: Date, locale: string): string {
  return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' }).format(date);
}

/** "lunes, 15 de diciembre de 2026" with the first letter capitalized. */
export function formatLongDate(date: Date, locale: string): string {
  const text = new Intl.DateTimeFormat(locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
  return text.charAt(0).toLocaleUpperCase(locale) + text.slice(1);
}
