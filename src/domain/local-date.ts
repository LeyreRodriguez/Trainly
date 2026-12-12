/** Calendar day in the user's local time, e.g. "2026-12-15". */
export type LocalDate = string;

const localDatePattern = /^(\d{4})-(\d{2})-(\d{2})$/;

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

export function toLocalDate(date: Date): LocalDate {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Local midnight of the given day. */
export function fromLocalDate(localDate: LocalDate): Date {
  const match = localDatePattern.exec(localDate);
  if (!match) {
    throw new Error(`Invalid local date: ${localDate}`);
  }
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

export function isLocalDate(value: string): value is LocalDate {
  const match = localDatePattern.exec(value);
  if (!match) {
    return false;
  }
  return toLocalDate(fromLocalDate(value)) === value; // rejects e.g. 2026-02-30
}

export function addDays(localDate: LocalDate, days: number): LocalDate {
  const date = fromLocalDate(localDate);
  date.setDate(date.getDate() + days);
  return toLocalDate(date);
}
