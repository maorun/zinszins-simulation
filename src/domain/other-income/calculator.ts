/**
 * Main orchestration for calculating other income across sources and years
 */

import { applyElterngeldLogic, applyKindergeldLogic } from './family-benefits'
import {
  applyBURenteLogic,
  applyKapitallebensversicherungLogic,
  applyPflegezusatzversicherungLogic,
  applyRisikolebensversicherungLogic,
} from './insurance'
import { applyRiesterRenteLogic, applyRuerupRenteLogic } from './pensions'
import { applyVersorgungsbezugLogic } from './versorgungsbezug'
import { applySurvivorPensionLogic } from './survivor-pension'
import { calculateRealEstateIncome } from './real-estate'
import { applyAltersentlastungsbetragToYearSources, calculateTaxAndNet } from './tax'
import type {
  OtherIncomeConfiguration,
  OtherIncomeResult,
  OtherIncomeSource,
  OtherIncomeYearResult,
} from './types'

// Helper: Check if income source is active for year
function isIncomeActiveForYear(source: OtherIncomeSource, year: number): boolean {
  return source.enabled && year >= source.startYear && (!source.endYear || year <= source.endYear)
}

function calculateGrossAmounts(
  source: OtherIncomeSource,
  yearsFromStart: number,
  inflationFactor: number,
): {
  grossMonthlyAmount: number
  grossAnnualAmount: number
  realEstateDetails?: OtherIncomeYearResult['realEstateDetails']
} {
  let grossMonthlyAmount = source.monthlyAmount * inflationFactor
  let grossAnnualAmount = grossMonthlyAmount * 12
  let realEstateDetails: OtherIncomeYearResult['realEstateDetails']

  if (source.type === 'rental' && source.realEstateConfig) {
    const result = calculateRealEstateIncome(source.realEstateConfig, grossAnnualAmount, yearsFromStart)
    grossAnnualAmount = result.netIncome
    grossMonthlyAmount = grossAnnualAmount / 12
    realEstateDetails = result.details
  }

  return {
    grossMonthlyAmount,
    grossAnnualAmount,
    realEstateDetails,
  }
}

interface IncomeTypeLogicResult {
  grossMonthlyAmount: number
  grossAnnualAmount: number
  kindergeldDetails?: OtherIncomeYearResult['kindergeldDetails']
  elterngeldDetails?: OtherIncomeYearResult['elterngeldDetails']
  buRenteDetails?: OtherIncomeYearResult['buRenteDetails']
  kapitallebensversicherungDetails?: OtherIncomeYearResult['kapitallebensversicherungDetails']
  pflegezusatzversicherungDetails?: OtherIncomeYearResult['pflegezusatzversicherungDetails']
  risikolebensversicherungDetails?: OtherIncomeYearResult['risikolebensversicherungDetails']
  ruerupRenteDetails?: OtherIncomeYearResult['ruerupRenteDetails']
  riesterRenteDetails?: OtherIncomeYearResult['riesterRenteDetails']
  versorgungsbezugDetails?: OtherIncomeYearResult['versorgungsbezugDetails']
  survivorPensionDetails?: OtherIncomeYearResult['survivorPensionDetails']
}

/** Options that depend on the other sources of the same year */
interface YearCalculationOptions {
  /** Deduct the Werbungskosten-Pauschbetrag for Versorgungsbezüge (only once per year) */
  includeWerbungskostenPauschbetrag?: boolean
}

// Helper: Apply all income type-specific logic
function applyIncomeTypeLogic(
  source: OtherIncomeSource,
  year: number,
  initialAmounts: { grossMonthlyAmount: number; grossAnnualAmount: number },
  options: YearCalculationOptions = {},
): IncomeTypeLogicResult {
  let result: IncomeTypeLogicResult = applyKindergeldLogic(source, year, initialAmounts)
  result = applyElterngeldLogic(source, year, result)
  result = applyBURenteLogic(source, year, result)
  result = applyKapitallebensversicherungLogic(source, year, result)
  result = applyPflegezusatzversicherungLogic(source, year, result)
  result = applyRisikolebensversicherungLogic(source, year, result)
  result = applyRuerupRenteLogic(source, year, result)
  result = applyRiesterRenteLogic(source, year, result)
  result = applyVersorgungsbezugLogic(source, year, result, options)
  result = applySurvivorPensionLogic(source, year, result)

  return result
}

// Helper: Assign first set of income type details
function assignIncomeTypeDetails1(
  result: OtherIncomeYearResult,
  incomeTypeResult: {
    kindergeldDetails?: OtherIncomeYearResult['kindergeldDetails']
    elterngeldDetails?: OtherIncomeYearResult['elterngeldDetails']
    buRenteDetails?: OtherIncomeYearResult['buRenteDetails']
    kapitallebensversicherungDetails?: OtherIncomeYearResult['kapitallebensversicherungDetails']
  },
): void {
  if (incomeTypeResult.kindergeldDetails) result.kindergeldDetails = incomeTypeResult.kindergeldDetails
  if (incomeTypeResult.elterngeldDetails) result.elterngeldDetails = incomeTypeResult.elterngeldDetails
  if (incomeTypeResult.buRenteDetails) result.buRenteDetails = incomeTypeResult.buRenteDetails
  if (incomeTypeResult.kapitallebensversicherungDetails)
    result.kapitallebensversicherungDetails = incomeTypeResult.kapitallebensversicherungDetails
}

// Helper: Assign second set of income type details
function assignIncomeTypeDetails2(
  result: OtherIncomeYearResult,
  incomeTypeResult: {
    pflegezusatzversicherungDetails?: OtherIncomeYearResult['pflegezusatzversicherungDetails']
    risikolebensversicherungDetails?: OtherIncomeYearResult['risikolebensversicherungDetails']
    ruerupRenteDetails?: OtherIncomeYearResult['ruerupRenteDetails']
    riesterRenteDetails?: OtherIncomeYearResult['riesterRenteDetails']
    versorgungsbezugDetails?: OtherIncomeYearResult['versorgungsbezugDetails']
    survivorPensionDetails?: OtherIncomeYearResult['survivorPensionDetails']
  },
): void {
  if (incomeTypeResult.pflegezusatzversicherungDetails)
    result.pflegezusatzversicherungDetails = incomeTypeResult.pflegezusatzversicherungDetails
  if (incomeTypeResult.risikolebensversicherungDetails)
    result.risikolebensversicherungDetails = incomeTypeResult.risikolebensversicherungDetails
  if (incomeTypeResult.ruerupRenteDetails)
    result.ruerupRenteDetails = incomeTypeResult.ruerupRenteDetails
  if (incomeTypeResult.riesterRenteDetails)
    result.riesterRenteDetails = incomeTypeResult.riesterRenteDetails
  if (incomeTypeResult.versorgungsbezugDetails)
    result.versorgungsbezugDetails = incomeTypeResult.versorgungsbezugDetails
  if (incomeTypeResult.survivorPensionDetails)
    result.survivorPensionDetails = incomeTypeResult.survivorPensionDetails
}

// Helper: Build the final year result
function assignIncomeTypeDetails(
  result: OtherIncomeYearResult,
  incomeTypeResult: IncomeTypeLogicResult,
): void {
  assignIncomeTypeDetails1(result, incomeTypeResult)
  assignIncomeTypeDetails2(result, incomeTypeResult)
}

function buildYearResult(
  source: OtherIncomeSource,
  incomeTypeResult: IncomeTypeLogicResult,
  realEstateDetails: OtherIncomeYearResult['realEstateDetails'],
  inflationFactor: number,
): OtherIncomeYearResult {
  const { taxAmount, netAnnualAmount, netMonthlyAmount } = calculateTaxAndNet(
    source,
    incomeTypeResult.grossAnnualAmount,
    incomeTypeResult.buRenteDetails,
    incomeTypeResult.kapitallebensversicherungDetails,
    incomeTypeResult.versorgungsbezugDetails ?? incomeTypeResult.survivorPensionDetails,
  )

  const result: OtherIncomeYearResult = {
    source,
    grossAnnualAmount: incomeTypeResult.grossAnnualAmount,
    grossMonthlyAmount: incomeTypeResult.grossMonthlyAmount,
    taxAmount,
    netAnnualAmount,
    netMonthlyAmount,
    inflationFactor,
  }

  if (realEstateDetails) result.realEstateDetails = realEstateDetails
  assignIncomeTypeDetails(result, incomeTypeResult)

  return result
}

export function calculateOtherIncomeForYear(
  source: OtherIncomeSource,
  year: number,
  options: YearCalculationOptions = {},
): OtherIncomeYearResult | null {
  if (!isIncomeActiveForYear(source, year)) {
    return null
  }

  const yearsFromStart = year - source.startYear
  const inflationFactor = Math.pow(1 + source.inflationRate / 100, yearsFromStart)

  const {
    grossMonthlyAmount: initialGrossMonthly,
    grossAnnualAmount: initialGrossAnnual,
    realEstateDetails,
  } = calculateGrossAmounts(source, yearsFromStart, inflationFactor)

  const incomeTypeResult = applyIncomeTypeLogic(
    source,
    year,
    {
      grossMonthlyAmount: initialGrossMonthly,
      grossAnnualAmount: initialGrossAnnual,
    },
    options,
  )

  // Return null for Kapitallebensversicherung if not the payout year
  const isNonPayoutKLV =
    source.type === 'kapitallebensversicherung' &&
    incomeTypeResult.kapitallebensversicherungDetails &&
    !incomeTypeResult.kapitallebensversicherungDetails.isPayoutYear

  if (isNonPayoutKLV) {
    return null
  }

  return buildYearResult(source, incomeTypeResult, realEstateDetails, inflationFactor)
}

function calculateOtherIncomeForAllSourcesInYear(
  sourcesConfig: OtherIncomeSource[],
  year: number,
  effectiveBirthYear: number | undefined,
): OtherIncomeResult[number] {
  const sources: OtherIncomeYearResult[] = []
  // The Werbungskosten-Pauschbetrag for Versorgungsbezüge applies once per taxpayer and year
  let pauschbetragUsed = false

  for (const source of sourcesConfig) {
    const yearResult = calculateOtherIncomeForYear(source, year, {
      includeWerbungskostenPauschbetrag: !pauschbetragUsed,
    })
    if (yearResult) {
      sources.push(yearResult)
      if ((yearResult.versorgungsbezugDetails?.werbungskostenPauschbetrag ?? 0) > 0) {
        pauschbetragUsed = true
      }
    }
  }

  const altersentlastungsbetragDetails =
    effectiveBirthYear !== undefined
      ? applyAltersentlastungsbetragToYearSources(sources, effectiveBirthYear, year)
      : undefined

  return {
    sources,
    totalNetAnnualAmount: sources.reduce((sum, s) => sum + s.netAnnualAmount, 0),
    totalTaxAmount: sources.reduce((sum, s) => sum + s.taxAmount, 0),
    ...(altersentlastungsbetragDetails
      ? {
          altersentlastungsbetrag: altersentlastungsbetragDetails.deduction,
          altersentlastungsbetragDetails,
        }
      : {}),
  }
}

/**
 * Calculate other income across multiple years for all sources
 */
export function calculateOtherIncome(
  config: OtherIncomeConfiguration,
  startYear: number,
  endYear: number,
  birthYear?: number,
): OtherIncomeResult {
  const result: OtherIncomeResult = {}

  if (!config.enabled || !config.sources.length) {
    return result
  }

  const effectiveBirthYear = birthYear ?? config.birthYear

  for (let year = startYear; year <= endYear; year++) {
    result[year] = calculateOtherIncomeForAllSourcesInYear(config.sources, year, effectiveBirthYear)
  }

  return result
}
