/** Formats a training volume: "850 kg" below a tonne, "12,4 t" (locale-aware) above. */
export function formatVolume(volumeKg: number, locale: string): string {
  if (volumeKg < 1000) {
    return `${new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(volumeKg)} kg`;
  }
  return `${new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(volumeKg / 1000)} t`;
}
