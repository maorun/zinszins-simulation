import {
  INCOME_TAX_TARIFFS,
  LATEST_TARIFF_YEAR,
  getIncomeTaxTariff,
  type IncomeTaxTariff,
} from '@domain/income-tax-tariff'
import { OFFICIAL_BASISZINSEN, LATEST_OFFICIAL_BASISZINS_YEAR } from '@domain/basiszins-table'
import {
  SOLI_THRESHOLDS,
  LATEST_SOLI_YEAR,
  getSoliThresholds,
  type SoliYearThresholds,
} from '@domain/solidaritaetszuschlag'

export {
  INCOME_TAX_TARIFFS,
  LATEST_TARIFF_YEAR,
  getIncomeTaxTariff,
  OFFICIAL_BASISZINSEN,
  LATEST_OFFICIAL_BASISZINS_YEAR,
  SOLI_THRESHOLDS,
  LATEST_SOLI_YEAR,
  getSoliThresholds,
}
export type { IncomeTaxTariff, SoliYearThresholds }

/**
 * Grundfreibetrag for 2023 (§ 32a EStG), also used as the § 33a EStG adult
 * maintenance deduction cap in legacy calculations.
 */
export const GRUNDFREIBETRAG_2023 = 10908

/**
 * Initial 2024 Grundfreibetrag before the retroactive increase to 11,784 €.
 * Retained for legacy constants (`GERMAN_TAX_CONSTANTS.GRUNDFREIBETRAG_2024`,
 * `INCOME_TAX_BRACKETS` in `business-sale.ts`, `CHILD_TAX_ALLOWANCES.GRUNDFREIBETRAG`).
 */
export const GRUNDFREIBETRAG_2024_INITIAL = 11604

/**
 * Grundfreibetrag (basic tax allowance) per tax year according to § 32a EStG.
 * Single source of truth for the withdrawal phase, severance tax, and alimony cap.
 */
export const GRUNDFREIBETRAG_BY_YEAR: Readonly<Record<number, number>> = {
  2023: GRUNDFREIBETRAG_2023,
  ...Object.fromEntries(INCOME_TAX_TARIFFS.map((tariff) => [tariff.year, tariff.grundfreibetrag])),
}

const EARLIEST_GRUNDFREIBETRAG_YEAR = Math.min(...Object.keys(GRUNDFREIBETRAG_BY_YEAR).map(Number))
const LATEST_GRUNDFREIBETRAG_YEAR = Math.max(...Object.keys(GRUNDFREIBETRAG_BY_YEAR).map(Number))

/**
 * Returns the Grundfreibetrag for a year.
 * Years before the first known year use the first value.
 * Years after the last known year use the value of the latest known year.
 * Years that are not finite (for example NaN) use the first value.
 */
export function getGrundfreibetragForYear(year: number): number {
  if (!Number.isFinite(year)) {
    return GRUNDFREIBETRAG_BY_YEAR[EARLIEST_GRUNDFREIBETRAG_YEAR]
  }
  const clampedYear = Math.min(Math.max(Math.trunc(year), EARLIEST_GRUNDFREIBETRAG_YEAR), LATEST_GRUNDFREIBETRAG_YEAR)
  return GRUNDFREIBETRAG_BY_YEAR[clampedYear]
}

/** Combined German tax values for a single assessment year. */
export interface TaxYearValues {
  year: number
  grundfreibetrag: number
  basiszins: number
  soli: SoliYearThresholds
  tariff: IncomeTaxTariff
}

/** Latest assessment year with complete centralized tax data. */
export const LATEST_TAX_YEAR = Math.max(LATEST_TARIFF_YEAR, LATEST_OFFICIAL_BASISZINS_YEAR, LATEST_SOLI_YEAR)

const EARLIEST_BASISZINS_YEAR = Math.min(...Object.keys(OFFICIAL_BASISZINSEN).map(Number))

function getOfficialBasiszinsForYear(year: number): number {
  if (!Number.isFinite(year)) {
    return OFFICIAL_BASISZINSEN[LATEST_OFFICIAL_BASISZINS_YEAR]
  }
  const clampedYear = Math.min(Math.max(Math.trunc(year), EARLIEST_BASISZINS_YEAR), LATEST_OFFICIAL_BASISZINS_YEAR)
  return OFFICIAL_BASISZINSEN[clampedYear] ?? OFFICIAL_BASISZINSEN[LATEST_OFFICIAL_BASISZINS_YEAR]
}

/**
 * Central table of combined German tax values for each known assessment year (2023–2026).
 */
export const TAX_YEARS: Readonly<Record<number, TaxYearValues>> = Object.fromEntries(
  Object.keys(GRUNDFREIBETRAG_BY_YEAR)
    .map(Number)
    .sort((a, b) => a - b)
    .map((year) => [
      year,
      {
        year,
        grundfreibetrag: getGrundfreibetragForYear(year),
        basiszins: getOfficialBasiszinsForYear(year),
        soli: getSoliThresholds(year),
        tariff: getIncomeTaxTariff(year),
      },
    ]),
)

/**
 * Returns the combined German tax values for a given assessment year.
 * Defaults to `LATEST_TAX_YEAR`.
 */
export function getTaxYearValues(year: number = LATEST_TAX_YEAR): TaxYearValues {
  const resolvedYear = Number.isFinite(year) ? Math.trunc(year) : LATEST_TAX_YEAR
  if (TAX_YEARS[resolvedYear]) {
    return TAX_YEARS[resolvedYear]
  }
  return {
    year: resolvedYear,
    grundfreibetrag: getGrundfreibetragForYear(resolvedYear),
    basiszins: getOfficialBasiszinsForYear(resolvedYear),
    soli: getSoliThresholds(resolvedYear),
    tariff: getIncomeTaxTariff(resolvedYear),
  }
}
