/** Formats a weight in kilograms: "62,5 kg" (locale-aware, at most one decimal). */
export function formatWeight(weightKg: number, locale: string): string {
  return `${new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(weightKg)} kg`;
}
