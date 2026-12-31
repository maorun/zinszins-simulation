/**
 * Survivor pension (Witwenrente, § 46 SGB VI) as other income source.
 * The amount comes from the partner pension, the income offset (§ 97 SGB VI)
 * and the Besteuerungsanteil of the first partner pension (Folgerente, § 22 EStG).
 */

import { calculateRentenfreibetrag } from '../statutory-pension'
import {
  SURVIVOR_PENSION_RATE,
  calculateFolgerenteBesteuerungsanteil,
  calculateSurvivorPension,
  type SurvivorPensionResult,
} from '../survivor-pension'
import type { OtherIncomeSource, OtherIncomeYearResult, SurvivorPensionConfig } from './types'

/** Inputs of the yearly calculation that come from the income source */
export interface SurvivorPensionSourceParams {
  config: SurvivorPensionConfig
  /** First year of the survivor pension */
  startYear: number
  /** Yearly adjustment of partner pension, own income and Rentenwert in % */
  inflationRate: number
}

export type SurvivorPensionYearResult = SurvivorPensionResult & {
  /** Gross monthly pension of the partner in this year (EUR) */
  partnerMonthlyPension: number
  /** Own net monthly income in this year (EUR) */
  ownNetMonthlyIncome: number
}

function toNonNegativeNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(0, value) : fallback
}

function toYear(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.round(value) : fallback
}

/**
 * Config of a source. Imported or old data can lack the config or hold invalid values.
 * Without a config, the monthly amount of the source counts as the pension and the start year
 * of the source counts as the first pension year of the partner. Invalid numbers become 0.
 */
function getEffectiveConfig(source: OtherIncomeSource): SurvivorPensionConfig {
  const config = source.survivorPensionConfig
  if (!config) {
    return {
      partnerMonthlyPension: toNonNegativeNumber(source.monthlyAmount, 0) / SURVIVOR_PENSION_RATE,
      partnerPensionStartYear: source.startYear,
      ownNetMonthlyIncome: 0,
      numberOfChildren: 0,
    }
  }
  return {
    partnerMonthlyPension: toNonNegativeNumber(config.partnerMonthlyPension, 0),
    partnerPensionStartYear: toYear(config.partnerPensionStartYear, source.startYear),
    ownNetMonthlyIncome: toNonNegativeNumber(config.ownNetMonthlyIncome, 0),
    numberOfChildren: toNonNegativeNumber(config.numberOfChildren, 0),
  }
}

/**
 * Pension of one year. Partner pension and own income are given for the start year
 * and grow with the inflation rate, as does the Rentenwert after the last known year.
 * The income source logic, the editor and the input card all use this function.
 */
export function calculateSurvivorPensionForYear(
  params: SurvivorPensionSourceParams,
  year: number,
): SurvivorPensionYearResult {
  const { config, startYear, inflationRate } = params
  // A rate of -100 % or lower would flip the sign of the powers below
  const growthRate = Math.max(-1, inflationRate / 100)
  const factor = Math.pow(1 + growthRate, Math.max(0, year - startYear))
  const partnerMonthlyPension = config.partnerMonthlyPension * factor
  const ownNetMonthlyIncome = config.ownNetMonthlyIncome * factor
  const result = calculateSurvivorPension({
    partnerMonthlyPension,
    ownNetMonthlyIncome,
    numberOfChildren: config.numberOfChildren,
    year,
    rentenwertGrowthRate: growthRate,
  })
  return { ...result, partnerMonthlyPension, ownNetMonthlyIncome }
}

export function applySurvivorPensionLogic(
  source: OtherIncomeSource,
  year: number,
  amounts: { grossMonthlyAmount: number; grossAnnualAmount: number },
): {
  grossMonthlyAmount: number
  grossAnnualAmount: number
  survivorPensionDetails?: OtherIncomeYearResult['survivorPensionDetails']
} {
  // A net amount is already taxed: the Rentenfreibetrag applies to gross amounts only
  if (source.type !== 'survivor_pension' || source.amountType !== 'gross') {
    return amounts
  }

  const params: SurvivorPensionSourceParams = {
    config: getEffectiveConfig(source),
    startYear: source.startYear,
    inflationRate: source.inflationRate,
  }
  const pension = calculateSurvivorPensionForYear(params, year)
  const grossMonthlyAmount = pension.survivorPensionMonthly
  const grossAnnualAmount = grossMonthlyAmount * 12

  // Rentenfreibetrag is fixed from the gross annual amount of the year after the start (§ 22 EStG)
  const besteuerungsanteil = calculateFolgerenteBesteuerungsanteil(
    params.config.partnerPensionStartYear,
    source.startYear,
  )
  const firstFullYearMonthly = calculateSurvivorPensionForYear(params, source.startYear + 1).survivorPensionMonthly
  const rentenfreibetrag = calculateRentenfreibetrag(firstFullYearMonthly * 12, besteuerungsanteil)

  return {
    grossMonthlyAmount,
    grossAnnualAmount,
    survivorPensionDetails: {
      partnerMonthlyPension: pension.partnerMonthlyPension,
      grossBeforeOffsetMonthly: pension.grossBeforeOffsetMonthly,
      ownNetMonthlyIncome: pension.ownNetMonthlyIncome,
      freibetragMonthly: pension.freibetragMonthly,
      offsetMonthly: pension.offsetMonthly,
      survivorPensionMonthly: pension.survivorPensionMonthly,
      besteuerungsanteil,
      rentenfreibetrag,
      taxableAmount: Math.max(0, grossAnnualAmount - rentenfreibetrag),
    },
  }
}

/**
 * Set the monthly amount of a gross survivor pension source to the calculated pension of its start year.
 * The calculator ignores `monthlyAmount` for this type. The value serves lists, summaries and exports
 * and is display-only. It is rounded to cents.
 * Other sources, net sources and sources without a config stay unchanged.
 */
export function syncSurvivorPensionMonthlyAmount(source: OtherIncomeSource): OtherIncomeSource {
  if (source.type !== 'survivor_pension' || !source.survivorPensionConfig || source.amountType !== 'gross') {
    return source
  }
  const { survivorPensionMonthly } = calculateSurvivorPensionForYear(
    { config: getEffectiveConfig(source), startYear: source.startYear, inflationRate: source.inflationRate },
    source.startYear,
  )
  return { ...source, monthlyAmount: Math.round(survivorPensionMonthly * 100) / 100 }
}
