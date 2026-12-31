/**
 * Survivor pension (große Witwenrente / Witwerrente, § 46 SGB VI) with income offset (§ 97 SGB VI).
 *
 * The survivor pension is 55 % of the statutory pension of the deceased partner.
 * Own net income above the Freibetrag reduces it by 40 % of the excess amount.
 * The tax share of the pension follows the first pension of the partner (Folgerente, § 22 EStG).
 */

import { calculateBesteuerungsanteil } from './statutory-pension'

/** Share of the partner pension paid as große Witwenrente (§ 46 Abs. 2 SGB VI) */
export const SURVIVOR_PENSION_RATE = 0.55

/** Share of the own net income above the Freibetrag that reduces the pension (§ 97 Abs. 2 SGB VI) */
export const SURVIVOR_PENSION_INCOME_OFFSET_RATE = 0.4

/** Freibetrag of § 97 Abs. 2 SGB VI as multiple of the aktueller Rentenwert */
export const SURVIVOR_PENSION_FREIBETRAG_FACTOR = 26.4

/** Additional Freibetrag for each child as multiple of the aktueller Rentenwert */
export const SURVIVOR_PENSION_CHILD_FREIBETRAG_FACTOR = 5.6

/**
 * Aktueller Rentenwert in EUR, valid from 1 July of the year (§ 68 SGB VI).
 * The calculation applies this value to the whole calendar year (simplification).
 * Source: yearly Rentenwertbestimmungsverordnung.
 */
const RENTENWERT_BY_YEAR: Readonly<Record<number, number>> = {
  2023: 37.6,
  2024: 39.32,
  2025: 40.79,
  2026: 42.52,
}

const RENTENWERT_YEARS = Object.keys(RENTENWERT_BY_YEAR).map(Number)
const FIRST_RENTENWERT_YEAR = Math.min(...RENTENWERT_YEARS)
const LAST_RENTENWERT_YEAR = Math.max(...RENTENWERT_YEARS)

/**
 * Get the aktueller Rentenwert for a year.
 * Earlier years use the first known value. Later years use the last known value,
 * grown by the given yearly rate (default 0: constant).
 *
 * @param year - Calendar year
 * @param growthRate - Yearly growth after the last known year as fraction (0.02 = 2 %), negative rates count as 0
 */
export function getAktuellerRentenwert(rawYear: number, growthRate = 0): number {
  const year = Math.floor(rawYear)
  if (year <= FIRST_RENTENWERT_YEAR) {
    return RENTENWERT_BY_YEAR[FIRST_RENTENWERT_YEAR]
  }
  if (year <= LAST_RENTENWERT_YEAR) {
    return RENTENWERT_BY_YEAR[year]
  }
  // The Rentenwert never falls (Rentengarantie, § 68a SGB VI), so a negative rate counts as 0
  const effectiveGrowthRate = Math.max(0, growthRate)
  return RENTENWERT_BY_YEAR[LAST_RENTENWERT_YEAR] * Math.pow(1 + effectiveGrowthRate, year - LAST_RENTENWERT_YEAR)
}

export interface SurvivorPensionFreibetragParams {
  year: number
  /** Number of children with a claim to a Kinderzuschlag (default 0) */
  numberOfChildren?: number
  /** Yearly growth of the Rentenwert after the last known year as fraction (default 0) */
  rentenwertGrowthRate?: number
}

/**
 * Monthly Freibetrag of § 97 Abs. 2 SGB VI in EUR: 26.4 Rentenwerte,
 * plus 5.6 Rentenwerte for each child.
 */
export function calculateSurvivorPensionFreibetrag(params: SurvivorPensionFreibetragParams): number {
  const { year, numberOfChildren = 0, rentenwertGrowthRate = 0 } = params
  const rentenwert = getAktuellerRentenwert(year, rentenwertGrowthRate)
  const children = Math.max(0, Math.floor(numberOfChildren))
  return (SURVIVOR_PENSION_FREIBETRAG_FACTOR + SURVIVOR_PENSION_CHILD_FREIBETRAG_FACTOR * children) * rentenwert
}

export interface SurvivorPensionParams extends SurvivorPensionFreibetragParams {
  /** Gross monthly statutory pension of the deceased partner in EUR */
  partnerMonthlyPension: number
  /** Own net monthly income of the survivor in EUR (net of taxes and social contributions) */
  ownNetMonthlyIncome: number
}

export interface SurvivorPensionResult {
  /** 55 % of the partner pension before the income offset (monthly, EUR) */
  grossBeforeOffsetMonthly: number
  /** Freibetrag of § 97 SGB VI (monthly, EUR) */
  freibetragMonthly: number
  /** Own net income above the Freibetrag (monthly, EUR) */
  incomeAboveFreibetragMonthly: number
  /** Reduction of the pension by the income offset (monthly, EUR) */
  offsetMonthly: number
  /** Pension after the income offset, never below 0 (monthly, EUR) */
  survivorPensionMonthly: number
}

/**
 * Calculate the monthly survivor pension after the income offset.
 * Negative inputs count as 0.
 */
export function calculateSurvivorPension(params: SurvivorPensionParams): SurvivorPensionResult {
  const partnerMonthlyPension = Math.max(0, params.partnerMonthlyPension)
  const ownNetMonthlyIncome = Math.max(0, params.ownNetMonthlyIncome)

  const grossBeforeOffsetMonthly = partnerMonthlyPension * SURVIVOR_PENSION_RATE
  const freibetragMonthly = calculateSurvivorPensionFreibetrag(params)
  const incomeAboveFreibetragMonthly = Math.max(0, ownNetMonthlyIncome - freibetragMonthly)
  const offsetMonthly = Math.min(
    grossBeforeOffsetMonthly,
    incomeAboveFreibetragMonthly * SURVIVOR_PENSION_INCOME_OFFSET_RATE,
  )

  return {
    grossBeforeOffsetMonthly,
    freibetragMonthly,
    incomeAboveFreibetragMonthly,
    offsetMonthly,
    survivorPensionMonthly: grossBeforeOffsetMonthly - offsetMonthly,
  }
}

/**
 * Besteuerungsanteil in % of a survivor pension (Folgerente, § 22 Nr. 1 Satz 3 Buchst. a Doppelbuchst. aa EStG).
 * The percentage of the first pension of the partner applies, not the start year of the survivor pension.
 *
 * If the partner died before the first pension payment, no earlier pension exists.
 * Then the start year of the survivor pension applies.
 *
 * @param partnerPensionStartYear - Year of the first pension payment of the deceased partner
 * @param survivorPensionStartYear - First year of the survivor pension (optional upper bound)
 */
export function calculateFolgerenteBesteuerungsanteil(
  partnerPensionStartYear: number,
  survivorPensionStartYear?: number,
): number {
  const effectiveStartYear =
    survivorPensionStartYear === undefined
      ? partnerPensionStartYear
      : Math.min(partnerPensionStartYear, survivorPensionStartYear)
  return calculateBesteuerungsanteil(effectiveStartYear)
}
