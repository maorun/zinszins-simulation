import { FREIBETRAG_CONSTANTS } from '@domain/tax-constants'
import { getGrundfreibetragForYear as getTableGrundfreibetrag } from '@domain/tax-years'
import { performGuenstigerPruefung } from '../steuer'
import { calculateStatutoryPension, type StatutoryPensionConfig, type StatutoryPensionResult } from '../statutory-pension'
import {
  calculateOtherIncome,
  getTaxableOtherIncomeAmount,
  type OtherIncomeConfiguration,
  type OtherIncomeResult,
  type OtherIncomeYearResult,
} from '../other-income'
import {
  calculateHealthCareInsuranceForYear,
  calculateCoupleHealthInsuranceForYear,
  type HealthCareInsuranceConfig,
  type CoupleHealthInsuranceYearResult,
  type HealthCareInsuranceYearResult,
} from '../health-care-insurance'
import { calculateIncomeTaxWithProgressionsvorbehalt, getProgressionRelevantIncomeForYear } from '../progressionsvorbehalt'
import { calculateAltersentlastungsbetrag, isAltersentlastungsbetragEligibleIncomeType } from '../altersentlastungsbetrag'
import {
  applyPortfolioGrowthAndVorabTax,
  calculateVorabpauschaleForLayers,
  createVorabpauschaleDetails,
  DEFAULT_FREIBETRAG_BY_YEAR,
  processLayerWithdrawal,
} from './layers'
import type {
  MutableLayer,
  RealizedGainsTaxResult,
  YearHealthCareInsuranceResult,
  YearIncomeTaxParams,
  YearIncomeTaxResult,
  YearlyTaxesParams,
  YearlyTaxesResult,
} from './types'

/**
 * Helper function: Initialize statutory pension data if configured
 */
export function initializeStatutoryPensionData(
  statutoryPensionConfig: StatutoryPensionConfig | undefined,
  startYear: number,
  endYear: number,
): StatutoryPensionResult {
  return statutoryPensionConfig?.enabled
    ? calculateStatutoryPension(
        statutoryPensionConfig,
        startYear,
        endYear,
        0, // Income tax calculated centrally, not per source
        {}, // No Grundfreibetrag per source, applied centrally
      )
    : {}
}

/**
 * Helper function: Initialize other income data if configured
 */
export function initializeOtherIncomeData(
  otherIncomeConfig: OtherIncomeConfiguration | undefined,
  startYear: number,
  endYear: number,
  birthYear?: number,
): OtherIncomeResult {
  return otherIncomeConfig?.enabled ? calculateOtherIncome(otherIncomeConfig, startYear, endYear, birthYear) : {}
}

/**
 * Helper function: Create Freibetrag accessor function
 */
export function createFreibetragAccessor(freibetragPerYear?: { [year: number]: number }): (year: number) => number {
  return (year: number): number => {
    if (freibetragPerYear && freibetragPerYear[year] !== undefined) {
      return freibetragPerYear[year]
    }
    return DEFAULT_FREIBETRAG_BY_YEAR[2023] || FREIBETRAG_CONSTANTS.INDIVIDUAL
  }
}

/**
 * Helper function: Create Grundfreibetrag accessor function
 */
export function createGrundfreibetragAccessor(
  grundfreibetragPerYear?: { [year: number]: number },
): (year: number) => number {
  return (year: number): number => {
    if (grundfreibetragPerYear && grundfreibetragPerYear[year] !== undefined) {
      return grundfreibetragPerYear[year]
    }
    return getTableGrundfreibetrag(year)
  }
}

function resolveGrundfreibetrag(userValue: number | undefined, year: number | undefined): number {
  return userValue ?? getTableGrundfreibetrag(year ?? 2023)
}

export function calculateIncomeTax(
  withdrawalAmount: number,
  grundfreibetragOverride?: number,
  incomeTaxRate = 0.18,
  kirchensteuerAktiv = false,
  kirchensteuersatz = 9,
  progressionRelevantIncome = 0,
  year?: number,
): number {
  // Without a user value, use the Grundfreibetrag of the tax year (2023 when no year is given)
  const effectiveGrundfreibetrag = resolveGrundfreibetrag(grundfreibetragOverride, year)

  // If Progressionsvorbehalt is enabled (progression income > 0), use the special calculation
  if (progressionRelevantIncome > 0) {
    return calculateIncomeTaxWithProgressionsvorbehalt(
      withdrawalAmount,
      progressionRelevantIncome,
      kirchensteuerAktiv,
      kirchensteuersatz,
      year,
    )
  }

  // Standard calculation without Progressionsvorbehalt
  const taxableIncome = Math.max(0, withdrawalAmount - effectiveGrundfreibetrag)
  const baseIncomeTax = taxableIncome * incomeTaxRate

  // Calculate Kirchensteuer as percentage of income tax
  const kirchensteuer = kirchensteuerAktiv ? baseIncomeTax * (kirchensteuersatz / 100) : 0

  return baseIncomeTax + kirchensteuer
}

/**
 * Helper function: Calculate total taxable income from all sources
 */
function calculateAltersentlastungsbetragForOtherIncome(
  otherIncomeData: OtherIncomeResult,
  year: number,
  birthYear: number | undefined,
): number {
  if (birthYear === undefined || !otherIncomeData[year]?.sources) {
    return 0
  }

  const eligibleIncome = otherIncomeData[year].sources
    .filter(
      (source: OtherIncomeYearResult) =>
        source.source.amountType === 'gross' &&
        (source.grossAnnualAmount || 0) > 0 &&
        isAltersentlastungsbetragEligibleIncomeType(source.source.type),
    )
    .reduce((sum: number, source: OtherIncomeYearResult) => sum + (source.grossAnnualAmount || 0), 0)

  if (eligibleIncome <= 0) {
    return 0
  }

  return calculateAltersentlastungsbetrag(eligibleIncome, birthYear, year).deduction
}

function calculateTotalTaxableIncome(params: {
  entnahme: number
  year: number
  statutoryPensionData: StatutoryPensionResult
  otherIncomeData: OtherIncomeResult
  healthCareInsuranceData: HealthCareInsuranceYearResult | undefined
  healthCareInsuranceConfig: HealthCareInsuranceConfig | undefined
  birthYear?: number
}): { totalTaxableIncome: number; altersentlastungsbetrag: number } {
  const {
    entnahme,
    year,
    statutoryPensionData,
    otherIncomeData,
    healthCareInsuranceData,
    healthCareInsuranceConfig,
    birthYear,
  } = params

  let totalTaxableIncome = entnahme

  // Add taxable amount from statutory pension
  if (statutoryPensionData[year]?.taxableAmount) {
    totalTaxableIncome += statutoryPensionData[year].taxableAmount
  }

  // Add taxable amount from other income sources
  if (otherIncomeData[year]?.sources) {
    // Versorgungsbezüge enter with the taxable part after Versorgungsfreibetrag and Zuschlag (§ 19 Abs. 2 EStG)
    const otherIncomeGrossTotal = otherIncomeData[year].sources.reduce(
      (sum: number, source: OtherIncomeYearResult) => sum + getTaxableOtherIncomeAmount(source),
      0,
    )
    totalTaxableIncome += otherIncomeGrossTotal
  }

  // Deduct Altersentlastungsbetrag (§ 24a EStG) on eligible non-pension income
  const altersentlastungsbetrag = calculateAltersentlastungsbetragForOtherIncome(otherIncomeData, year, birthYear)
  totalTaxableIncome -= altersentlastungsbetrag

  // Deduct health care insurance contributions (tax-deductible in Germany)
  if (healthCareInsuranceData && healthCareInsuranceConfig?.enabled) {
    totalTaxableIncome -= healthCareInsuranceData.totalAnnual
  }

  return { totalTaxableIncome, altersentlastungsbetrag }
}

/**
 * Helper function: Calculate income tax with Grundfreibetrag
 */
export function calculateYearIncomeTax(params: YearIncomeTaxParams): YearIncomeTaxResult {
  const {
    enableGrundfreibetrag,
    entnahme,
    year,
    getGrundfreibetragForYear,
    statutoryPensionData,
    otherIncomeData,
    healthCareInsuranceData,
    healthCareInsuranceConfig,
    incomeTaxRate,
    kirchensteuerAktiv,
    kirchensteuersatz,
    progressionsvorbehaltConfig,
    birthYear,
  } = params

  let einkommensteuer = 0
  let genutzterGrundfreibetrag = 0
  let taxableIncome = 0
  let altersentlastungsbetrag = 0

  if (enableGrundfreibetrag) {
    const yearlyGrundfreibetrag = getGrundfreibetragForYear(year)

    const taxableResult = calculateTotalTaxableIncome({
      entnahme,
      year,
      statutoryPensionData,
      otherIncomeData,
      healthCareInsuranceData,
      healthCareInsuranceConfig,
      birthYear,
    })
    const totalTaxableIncome = taxableResult.totalTaxableIncome
    altersentlastungsbetrag = taxableResult.altersentlastungsbetrag

    // Get progression-relevant income for this year (e.g., foreign income)
    const progressionRelevantIncome = progressionsvorbehaltConfig
      ? getProgressionRelevantIncomeForYear(year, progressionsvorbehaltConfig)
      : 0

    // Calculate income tax on total taxable income
    // When incomeTaxRate is provided (Grundfreibetrag without Günstigerprüfung), use it
    // When incomeTaxRate is undefined (Günstigerprüfung active), progressive tax is used in realized gains calculation
    // Progressionsvorbehalt affects the tax rate when progression-relevant income exists
    einkommensteuer = calculateIncomeTax(
      totalTaxableIncome,
      yearlyGrundfreibetrag,
      incomeTaxRate || 0,
      kirchensteuerAktiv,
      kirchensteuersatz,
      progressionRelevantIncome,
      year,
    )
    genutzterGrundfreibetrag = Math.min(totalTaxableIncome, yearlyGrundfreibetrag)
    taxableIncome = Math.max(0, totalTaxableIncome - yearlyGrundfreibetrag)
  }

  return { einkommensteuer, genutzterGrundfreibetrag, taxableIncome, altersentlastungsbetrag }
}

/**
 * Build health care insurance data for couple mode
 */
function buildCoupleHealthCareData(
  coupleData: CoupleHealthInsuranceYearResult,
  config: HealthCareInsuranceConfig,
  year: number,
): HealthCareInsuranceYearResult {
  return {
    healthInsuranceAnnual: coupleData.totalAnnual,
    careInsuranceAnnual: 0,
    totalAnnual: coupleData.totalAnnual,
    healthInsuranceMonthly: coupleData.totalMonthly,
    careInsuranceMonthly: 0,
    totalMonthly: coupleData.totalMonthly,
    insuranceType: config.insuranceType,
    isRetirementPhase: year >= config.retirementStartYear,
    appliedAdditionalCareInsurance: false,
    usedFixedAmounts: false,
  }
}

/**
 * Helper function: Calculate health care insurance for a year
 */
export function calculateYearHealthCareInsurance(params: {
  healthCareInsuranceConfig: HealthCareInsuranceConfig | undefined
  year: number
  entnahme: number
  statutoryPensionData: StatutoryPensionResult
  birthYear: number | undefined
  capitalIncome?: number
}): YearHealthCareInsuranceResult {
  const { healthCareInsuranceConfig, year, entnahme, statutoryPensionData, birthYear, capitalIncome = 0 } = params
  let healthCareInsuranceData
  let coupleHealthCareInsuranceData: CoupleHealthInsuranceYearResult | undefined

  if (healthCareInsuranceConfig?.enabled) {
    const pensionAmount = statutoryPensionData[year]?.grossAnnualAmount || 0
    const currentAge = birthYear ? year - birthYear : 30

    if (healthCareInsuranceConfig.planningMode === 'couple') {
      // Use couple health insurance calculation
      coupleHealthCareInsuranceData = calculateCoupleHealthInsuranceForYear(
        healthCareInsuranceConfig,
        year,
        entnahme,
        pensionAmount,
        capitalIncome,
      )
      // For compatibility with existing logic, use the total from couple calculation
      healthCareInsuranceData = buildCoupleHealthCareData(
        coupleHealthCareInsuranceData,
        healthCareInsuranceConfig,
        year,
      )
    } else {
      // Use individual health insurance calculation
      healthCareInsuranceData = calculateHealthCareInsuranceForYear(
        healthCareInsuranceConfig,
        year,
        entnahme,
        pensionAmount,
        currentAge,
        capitalIncome,
      )
    }
  }

  return { healthCareInsuranceData, coupleHealthCareInsuranceData }
}

/**
 * Helper function: Calculate tax on realized gains
 */
export function calculateRealizedGainsTax(
  totalRealizedGain: number,
  yearlyFreibetrag: number,
  teilfreistellungsquote: number,
  taxRate: number,
  guenstigerPruefungAktiv: boolean,
  kirchensteuerAktiv: boolean,
  kirchensteuersatz: number,
  year?: number,
): RealizedGainsTaxResult {
  const taxableGain = totalRealizedGain > 0 ? totalRealizedGain * (1 - teilfreistellungsquote) : 0
  let taxOnRealizedGains = 0
  let guenstigerPruefungResult = null

  if (taxableGain > 0) {
    const gainAfterFreibetrag = Math.max(0, taxableGain - yearlyFreibetrag)

    if (guenstigerPruefungAktiv && gainAfterFreibetrag > 0) {
      // When Günstigerprüfung is active, always use progressive tax
      guenstigerPruefungResult = performGuenstigerPruefung(
        gainAfterFreibetrag,
        taxRate,
        undefined, // personalTaxRate not needed when using progressive tax
        teilfreistellungsquote,
        {
          grundfreibetrag: 0,
          alreadyUsedGrundfreibetrag: 0,
          kirchensteuerAktiv,
          kirchensteuersatz,
          useProgressiveTax: true,
          year,
        },
      )

      if (guenstigerPruefungResult.isFavorable === 'personal') {
        taxOnRealizedGains = guenstigerPruefungResult.personalTaxAmount
      } else {
        taxOnRealizedGains = guenstigerPruefungResult.abgeltungssteuerAmount
      }
    } else {
      taxOnRealizedGains = gainAfterFreibetrag * taxRate
    }
  }

  const freibetragUsedOnGains = Math.min(taxableGain, yearlyFreibetrag)
  const remainingFreibetrag = yearlyFreibetrag - freibetragUsedOnGains

  return {
    taxOnRealizedGains,
    freibetragUsedOnGains,
    remainingFreibetrag,
    guenstigerPruefungResult,
  }
}

/**
 * Calculate Vorabpauschale for the year
 */
function getYearVorabpauschaleData(params: YearlyTaxesParams) {
  return calculateVorabpauschaleForLayers({
    mutableLayers: params.mutableLayers,
    returnRate: params.returnRate,
    year: params.year,
    basiszinsConfiguration: params.basiszinsConfiguration,
    taxRate: params.taxRate,
    teilfreistellungsquote: params.teilfreistellungsquote,
    freibetragPerYear: params.freibetragPerYear,
  })
}

/**
 * Calculate realized gains tax for the year
 */
function getYearRealizedGainsTax(params: YearlyTaxesParams, totalRealizedGain: number, yearlyFreibetrag: number) {
  return calculateRealizedGainsTax(
    totalRealizedGain,
    yearlyFreibetrag,
    params.teilfreistellungsquote,
    params.taxRate,
    params.guenstigerPruefungAktiv,
    params.kirchensteuerAktiv,
    params.kirchensteuersatz,
    params.year,
  )
}

/**
 * Calculate income tax for the year
 */
function getYearIncomeTax(params: YearlyTaxesParams) {
  return calculateYearIncomeTax({
    enableGrundfreibetrag: params.enableGrundfreibetrag,
    entnahme: params.entnahme,
    year: params.year,
    getGrundfreibetragForYear: params.getGrundfreibetragForYear,
    statutoryPensionData: params.statutoryPensionData,
    otherIncomeData: params.otherIncomeData,
    healthCareInsuranceData: params.healthCareInsuranceData,
    healthCareInsuranceConfig: params.healthCareInsuranceConfig,
    incomeTaxRate: params.incomeTaxRate,
    kirchensteuerAktiv: params.kirchensteuerAktiv,
    kirchensteuersatz: params.kirchensteuersatz,
    progressionsvorbehaltConfig: params.progressionsvorbehaltConfig,
    birthYear: params.birthYear,
  })
}

/**
 * Calculate all tax-related values for the year
 */
export function calculateYearlyTaxes(params: YearlyTaxesParams): YearlyTaxesResult {
  const capitalAtStartOfYear = params.mutableLayers.reduce((sum: number, l: MutableLayer) => sum + l.currentValue, 0)

  const { totalPotentialVorabTax, vorabCalculations, yearlyFreibetrag, basiszins } = getYearVorabpauschaleData(params)

  const totalRealizedGainThisYear = processLayerWithdrawal(
    params.mutableLayers,
    params.effectiveWithdrawal,
    params.strategy,
    params.bucketUsed,
  )

  const {
    taxOnRealizedGains,
    freibetragUsedOnGains,
    remainingFreibetrag,
    guenstigerPruefungResult: guenstigerPruefungResultRealizedGains,
  } = getYearRealizedGainsTax(params, totalRealizedGainThisYear, yearlyFreibetrag)

  const { taxOnVorabpauschale, freibetragUsedOnVorab } = applyPortfolioGrowthAndVorabTax(
    vorabCalculations,
    totalPotentialVorabTax,
    remainingFreibetrag,
    params.returnRate,
    params.steuerReduzierenEndkapital,
  )

  const { einkommensteuer, genutzterGrundfreibetrag, taxableIncome, altersentlastungsbetrag } = getYearIncomeTax(params)

  const totalVorabpauschale = vorabCalculations.reduce((sum, calc) => sum + calc.vorabpauschaleBetrag, 0)

  const vorabpauschaleDetails = createVorabpauschaleDetails(
    totalVorabpauschale,
    vorabCalculations,
    basiszins,
    totalPotentialVorabTax,
    params.returnRate,
    capitalAtStartOfYear,
  )

  return {
    taxOnRealizedGains,
    freibetragUsedOnGains,
    taxOnVorabpauschale,
    freibetragUsedOnVorab,
    einkommensteuer,
    genutzterGrundfreibetrag,
    taxableIncome,
    altersentlastungsbetrag,
    guenstigerPruefungResultRealizedGains,
    totalVorabpauschale,
    vorabpauschaleDetails,
    capitalAtStartOfYear,
  }
}
