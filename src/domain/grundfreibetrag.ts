/**
 * Grundfreibetrag (basic tax allowance) per tax year according to §32a EStG.
 * Single source of truth for the withdrawal phase and the severance tax.
 */
export const GRUNDFREIBETRAG_BY_YEAR: Readonly<Record<number, number>> = {
  2023: 10908,
  2024: 11784,
  2025: 12096,
  2026: 12348,
}

const EARLIEST_YEAR = Math.min(...Object.keys(GRUNDFREIBETRAG_BY_YEAR).map(Number))
const LATEST_YEAR = Math.max(...Object.keys(GRUNDFREIBETRAG_BY_YEAR).map(Number))

/**
 * Returns the Grundfreibetrag for a year.
 * Years before the first known year use the first value.
 * Years after the last known year use the value of the latest known year.
 * Years that are not finite (for example NaN) use the first value.
 */
export function getGrundfreibetragForYear(year: number): number {
  if (!Number.isFinite(year)) {
    return GRUNDFREIBETRAG_BY_YEAR[EARLIEST_YEAR]
  }
  const clampedYear = Math.min(Math.max(Math.trunc(year), EARLIEST_YEAR), LATEST_YEAR)
  return GRUNDFREIBETRAG_BY_YEAR[clampedYear]
}
