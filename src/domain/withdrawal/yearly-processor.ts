import { determineYearsForGrowthRates, generateYearlyGrowthRates } from './growth-rates'
import {
  calculateInitialStartingCapital,
  initializeMutableLayers,
  updateFinalLayers,
} from './layers'
import {
  calculateYearHealthCareInsurance,
  calculateYearlyTaxes,
  createFreibetragAccessor,
  createGrundfreibetragAccessor,
  initializeOtherIncomeData,
  initializeStatutoryPensionData,
} from './income-tax'
import {
  calculateAdjustedWithdrawal,
  calculateBaseWithdrawalAmount,
  calculateMonthlyWithdrawal,
  initializeCashCushion,
  processBucketStrategyWithdrawal,
  processCashCushionRefill,
} from './strategies'
import { buildFinalYearResult } from './result-builders'
import type {
  AdjustedWithdrawalResult,
  BucketStrategyConfig,
  CalculateWithdrawalParams,
  MutableLayer,
  ProcessWithdrawalAmountsParams,
  ProcessWithdrawalAmountsResult,
  ProcessYearlyWithdrawalParams,
  WithdrawalResult,
  WithdrawalResultElement,
  WithdrawalStrategy,
  WithdrawalYearParams,
  YearlyTaxesResult,
} from './types'
import { DEFAULT_TAX_RATES } from '../tax-constants'

/**
 * Calculate initial capital and validate if withdrawal should proceed
 */
function calculateInitialCapitalAndValidate(
  mutableLayers: MutableLayer[],
  cashCushion: number,
): { capitalAtStartOfYear: number; shouldContinue: boolean; updatedCashCushion: number } {
  const capitalAtStartOfYear = mutableLayers.reduce((sum: number, l: MutableLayer) => sum + l.currentValue, 0)
  if (capitalAtStartOfYear <= 0) {
    return { capitalAtStartOfYear: 0, shouldContinue: false, updatedCashCushion: cashCushion }
  }
  return { capitalAtStartOfYear, shouldContinue: true, updatedCashCushion: cashCushion }
}

/**
 * Process bucket strategy refill and calculate final capital
 */
function processBucketRefillAndFinalCapital(params: {
  strategy: WithdrawalStrategy
  bucketConfig: BucketStrategyConfig | undefined
  returnRate: number
  capitalAtStartOfYear: number
  mutableLayers: MutableLayer[]
  bucketUsed: 'portfolio' | 'cash' | undefined
  entnahme: number
  currentCashCushion: number
}): {
  refillAmount: number
  finalCashCushion: number
  finalCapitalAtEndOfYear: number
} {
  const capitalAtEndOfYear = params.mutableLayers.reduce((sum: number, l: MutableLayer) => sum + l.currentValue, 0)

  const refillResult = processCashCushionRefill({
    strategy: params.strategy,
    bucketConfig: params.bucketConfig,
    returnRate: params.returnRate,
    capitalAtStartOfYear: params.capitalAtStartOfYear,
    capitalAtEndOfYear,
    bucketUsed: params.bucketUsed,
    entnahme: params.entnahme,
    cashCushion: params.currentCashCushion,
    mutableLayers: params.mutableLayers,
  })

  const finalCapitalAtEndOfYear = params.mutableLayers.reduce((sum: number, l: MutableLayer) => sum + l.currentValue, 0)

  return {
    refillAmount: refillResult.refillAmount,
    finalCashCushion: refillResult.updatedCashCushion,
    finalCapitalAtEndOfYear,
  }
}

/**
 * Calculate withdrawal context data (return rate and cash cushion)
 */
function calculateWithdrawalContext(
  yearlyGrowthRates: Record<number, number>,
  year: number,
  cashCushion: number,
): { returnRate: number; cashCushionAtStart: number } {
  return {
    returnRate: yearlyGrowthRates[year] || 0,
    cashCushionAtStart: cashCushion,
  }
}

/**
 * Get adjusted withdrawal data for the year
 */
function getAdjustedWithdrawalData(params: ProcessWithdrawalAmountsParams): AdjustedWithdrawalResult {
  return calculateAdjustedWithdrawal({
    strategy: params.strategy,
    baseWithdrawalAmount: params.baseWithdrawalAmount,
    capitalAtStartOfYear: params.capitalAtStartOfYear,
    year: params.year,
    startYear: params.startYear,
    yearlyGrowthRates: params.yearlyGrowthRates,
    rmdConfig: params.rmdConfig,
    kapitalverzehrConfig: params.kapitalverzehrConfig,
    birthYear: params.birthYear,
    inflationConfig: params.inflationConfig,
    dynamicConfig: params.dynamicConfig,
    bucketConfig: params.bucketConfig,
    steueroptimierteEntnahmeConfig: params.steueroptimierteEntnahmeConfig,
    getFreibetragForYear: params.getFreibetragForYear,
    taxRate: params.taxRate,
    teilfreistellungsquote: params.teilfreistellungsquote,
  })
}

/**
 * Process withdrawal amounts and bucket strategy
 */
function processWithdrawalAmounts(params: ProcessWithdrawalAmountsParams): ProcessWithdrawalAmountsResult {
  const adjustedWithdrawalData = getAdjustedWithdrawalData(params)
  const entnahme = Math.min(adjustedWithdrawalData.annualWithdrawal, params.capitalAtStartOfYear)

  const { returnRate, cashCushionAtStart } = calculateWithdrawalContext(
    params.yearlyGrowthRates,
    params.year,
    params.cashCushion,
  )

  const capitalIncome = Math.max(0, (params.capitalAtStartOfYear - entnahme) * returnRate)

  const insuranceData = calculateYearHealthCareInsurance({
    healthCareInsuranceConfig: params.healthCareInsuranceConfig,
    year: params.year,
    entnahme,
    statutoryPensionData: params.statutoryPensionData,
    birthYear: params.birthYear,
    capitalIncome,
  })

  const bucketData = processBucketStrategyWithdrawal(
    params.strategy,
    params.bucketConfig,
    params.cashCushion,
    entnahme,
    returnRate,
  )

  const monthlyData = calculateMonthlyWithdrawal(
    params.strategy,
    params.withdrawalFrequency,
    entnahme,
    returnRate,
    params.monthlyConfig,
    params.inflationConfig,
    params.year,
    params.startYear,
  )

  return {
    ...adjustedWithdrawalData,
    entnahme,
    ...insuranceData,
    returnRate,
    cashCushionAtStart,
    bucketUsed: bucketData.bucketUsed,
    currentCashCushion: bucketData.updatedCashCushion,
    effectiveWithdrawal: monthlyData.effectiveWithdrawal,
    monthlyWithdrawalAmount: monthlyData.monthlyAmount,
  }
}

/**
 * Parameters for orchestrating yearly withdrawal calculation
 */
type OrchestrateYearlyWithdrawalParams = {
  capitalAtStartOfYear: number
  yearParams: ProcessYearlyWithdrawalParams
}

/**
 * Result of orchestrating yearly withdrawal calculation
 */
type OrchestrateYearlyWithdrawalResult = {
  withdrawalData: ReturnType<typeof processWithdrawalAmounts>
  taxResults: ReturnType<typeof calculateYearlyTaxes>
  refillData: ReturnType<typeof processBucketRefillAndFinalCapital>
  totalTaxForYear: number
}

/**
 * Process withdrawal amounts for orchestration
 */
function getOrchestratedWithdrawalData(params: OrchestrateYearlyWithdrawalParams) {
  return processWithdrawalAmounts({
    strategy: params.yearParams.strategy,
    baseWithdrawalAmount: params.yearParams.baseWithdrawalAmount,
    capitalAtStartOfYear: params.capitalAtStartOfYear,
    year: params.yearParams.year,
    startYear: params.yearParams.startYear,
    yearlyGrowthRates: params.yearParams.yearlyGrowthRates,
    rmdConfig: params.yearParams.rmdConfig,
    kapitalverzehrConfig: params.yearParams.kapitalverzehrConfig,
    inflationConfig: params.yearParams.inflationConfig,
    dynamicConfig: params.yearParams.dynamicConfig,
    bucketConfig: params.yearParams.bucketConfig,
    steueroptimierteEntnahmeConfig: params.yearParams.steueroptimierteEntnahmeConfig,
    getFreibetragForYear: params.yearParams.getFreibetragForYear,
    taxRate: params.yearParams.taxRate,
    teilfreistellungsquote: params.yearParams.teilfreistellungsquote,
    withdrawalFrequency: params.yearParams.withdrawalFrequency,
    monthlyConfig: params.yearParams.monthlyConfig,
    cashCushion: params.yearParams.cashCushion,
    healthCareInsuranceConfig: params.yearParams.healthCareInsuranceConfig,
    statutoryPensionData: params.yearParams.statutoryPensionData,
    birthYear: params.yearParams.birthYear,
  })
}

/**
 * Calculate tax results for orchestration
 */
function getOrchestratedTaxResults(
  params: OrchestrateYearlyWithdrawalParams,
  withdrawalData: ReturnType<typeof processWithdrawalAmounts>,
) {
  return calculateYearlyTaxes({
    mutableLayers: params.yearParams.mutableLayers,
    returnRate: withdrawalData.returnRate,
    year: params.yearParams.year,
    basiszinsConfiguration: params.yearParams.basiszinsConfiguration,
    taxRate: params.yearParams.taxRate,
    teilfreistellungsquote: params.yearParams.teilfreistellungsquote,
    freibetragPerYear: params.yearParams.freibetragPerYear,
    effectiveWithdrawal: withdrawalData.effectiveWithdrawal,
    strategy: params.yearParams.strategy,
    bucketUsed: withdrawalData.bucketUsed,
    guenstigerPruefungAktiv: params.yearParams.guenstigerPruefungAktiv,
    incomeTaxRate: params.yearParams.incomeTaxRate,
    kirchensteuerAktiv: params.yearParams.kirchensteuerAktiv,
    kirchensteuersatz: params.yearParams.kirchensteuersatz,
    steuerReduzierenEndkapital: params.yearParams.steuerReduzierenEndkapital,
    enableGrundfreibetrag: params.yearParams.enableGrundfreibetrag,
    entnahme: withdrawalData.entnahme,
    getGrundfreibetragForYear: params.yearParams.getGrundfreibetragForYear,
    statutoryPensionData: params.yearParams.statutoryPensionData,
    otherIncomeData: params.yearParams.otherIncomeData,
    healthCareInsuranceData: withdrawalData.healthCareInsuranceData,
    healthCareInsuranceConfig: params.yearParams.healthCareInsuranceConfig,
    progressionsvorbehaltConfig: params.yearParams.progressionsvorbehaltConfig,
    birthYear: params.yearParams.birthYear,
  })
}

/**
 * Calculate refill data for orchestration
 */
function getOrchestratedRefillData(
  params: OrchestrateYearlyWithdrawalParams,
  withdrawalData: ReturnType<typeof processWithdrawalAmounts>,
  taxResults: YearlyTaxesResult,
) {
  return processBucketRefillAndFinalCapital({
    strategy: params.yearParams.strategy,
    bucketConfig: params.yearParams.bucketConfig,
    returnRate: withdrawalData.returnRate,
    capitalAtStartOfYear: taxResults.capitalAtStartOfYear,
    mutableLayers: params.yearParams.mutableLayers,
    bucketUsed: withdrawalData.bucketUsed,
    entnahme: withdrawalData.entnahme,
    currentCashCushion: withdrawalData.currentCashCushion,
  })
}

/**
 * Orchestrate the complete withdrawal calculation for a year
 */
function orchestrateYearlyWithdrawalCalculation(
  params: OrchestrateYearlyWithdrawalParams,
): OrchestrateYearlyWithdrawalResult {
  const withdrawalData = getOrchestratedWithdrawalData(params)
  const taxResults = getOrchestratedTaxResults(params, withdrawalData)
  const refillData = getOrchestratedRefillData(params, withdrawalData, taxResults)
  const totalTaxForYear = taxResults.taxOnRealizedGains + taxResults.taxOnVorabpauschale + taxResults.einkommensteuer

  return { withdrawalData, taxResults, refillData, totalTaxForYear }
}

/**
 * Process a single year of withdrawal calculation
 * This is the main orchestrator for yearly withdrawal logic
 */
function processYearlyWithdrawal(params: ProcessYearlyWithdrawalParams): {
  yearResult: WithdrawalResultElement | null
  updatedCashCushion: number
  shouldContinue: boolean
} {
  const {
    capitalAtStartOfYear,
    shouldContinue,
    updatedCashCushion: initialCushion,
  } = calculateInitialCapitalAndValidate(params.mutableLayers, params.cashCushion)

  if (!shouldContinue) {
    return { yearResult: null, updatedCashCushion: initialCushion, shouldContinue: false }
  }

  const { withdrawalData, taxResults, refillData, totalTaxForYear } = orchestrateYearlyWithdrawalCalculation({
    capitalAtStartOfYear,
    yearParams: params,
  })

  const yearResult = buildFinalYearResult({
    year: params.year,
    capitalAtStartOfYear,
    withdrawalData,
    taxResults,
    refillData,
    totalTaxForYear,
    inflationConfig: params.inflationConfig,
    enableGrundfreibetrag: params.enableGrundfreibetrag,
    strategy: params.strategy,
    bucketConfig: params.bucketConfig,
    statutoryPensionData: params.statutoryPensionData,
    otherIncomeData: params.otherIncomeData,
    healthCareInsuranceConfig: params.healthCareInsuranceConfig,
  })

  return { yearResult, updatedCashCushion: refillData.finalCashCushion, shouldContinue: true }
}

function processAllWithdrawalYears(
  startYear: number,
  endYear: number,
  initialCashCushion: number,
  params: WithdrawalYearParams,
): WithdrawalResult {
  const result: WithdrawalResult = {}
  let cashCushion = initialCashCushion

  for (let year = startYear; year <= endYear; year++) {
    const { yearResult, updatedCashCushion, shouldContinue } = processYearlyWithdrawal({
      year,
      cashCushion,
      ...params,
    })

    if (!shouldContinue) break

    cashCushion = updatedCashCushion
    if (yearResult) {
      result[year] = yearResult
    }
  }

  return result
}

/**
 * Initialize all data sources and configurations for the withdrawal calculation.
 */
function initializeWithdrawalData(params: CalculateWithdrawalParams) {
  const {
    startYear,
    endYear,
    strategy,
    returnConfig,
    bucketConfig,
    statutoryPensionConfig,
    otherIncomeConfig,
    elements,
    freibetragPerYear,
    grundfreibetragPerYear,
  } = params

  const getFreibetragForYear = createFreibetragAccessor(freibetragPerYear)
  const getGrundfreibetragForYear = createGrundfreibetragAccessor(grundfreibetragPerYear)
  const allYears = determineYearsForGrowthRates(startYear, endYear, strategy, bucketConfig)
  const yearlyGrowthRates = generateYearlyGrowthRates(allYears, returnConfig)
  const statutoryPensionData = initializeStatutoryPensionData(statutoryPensionConfig, startYear, endYear)
  const otherIncomeData = initializeOtherIncomeData(otherIncomeConfig, startYear, endYear, params.birthYear)
  const initialStartingCapital = calculateInitialStartingCapital(elements, startYear)
  const mutableLayers = initializeMutableLayers(elements, startYear)

  const baseWithdrawalAmount = calculateBaseWithdrawalAmount({
    strategy,
    initialStartingCapital,
    monthlyConfig: params.monthlyConfig,
    customPercentage: params.customPercentage,
    dynamicConfig: params.dynamicConfig,
    bucketConfig: params.bucketConfig,
    rmdConfig: params.rmdConfig,
    kapitalerhaltConfig: params.kapitalerhaltConfig,
    steueroptimierteEntnahmeConfig: params.steueroptimierteEntnahmeConfig,
  })
  const initialCashCushion = initializeCashCushion(strategy, bucketConfig)

  return {
    getFreibetragForYear,
    getGrundfreibetragForYear,
    yearlyGrowthRates,
    statutoryPensionData,
    otherIncomeData,
    initialStartingCapital,
    mutableLayers,
    baseWithdrawalAmount,
    initialCashCushion,
  }
}

export function calculateWithdrawal(params: CalculateWithdrawalParams): {
  result: WithdrawalResult
  finalLayers: MutableLayer[]
} {
  const {
    getFreibetragForYear,
    getGrundfreibetragForYear,
    yearlyGrowthRates,
    statutoryPensionData,
    otherIncomeData,
    mutableLayers,
    baseWithdrawalAmount,
    initialCashCushion,
  } = initializeWithdrawalData(params)

  const yearParams: WithdrawalYearParams = {
    ...params,
    withdrawalFrequency: params.withdrawalFrequency || 'yearly',
    taxRate: params.taxRate || DEFAULT_TAX_RATES.KAPITALERTRAGSTEUER,
    teilfreistellungsquote: params.teilfreistellungsquote || 0.3,
    steuerReduzierenEndkapital: params.steuerReduzierenEndkapital !== false,
    kirchensteuerAktiv: params.kirchensteuerAktiv || false,
    kirchensteuersatz: params.kirchensteuersatz || 9,
    guenstigerPruefungAktiv: params.guenstigerPruefungAktiv || false,
    incomeTaxRate: params.incomeTaxRate,
    baseWithdrawalAmount,
    getFreibetragForYear,
    getGrundfreibetragForYear,
    yearlyGrowthRates,
    statutoryPensionData,
    otherIncomeData,
    mutableLayers,
    monthlyConfig: params.monthlyConfig,
    inflationConfig: params.inflationConfig,
    progressionsvorbehaltConfig: params.progressionsvorbehaltConfig,
  }

  // Process all withdrawal years
  const result = processAllWithdrawalYears(params.startYear, params.endYear, initialCashCushion, yearParams)

  const finalLayers = updateFinalLayers(mutableLayers, params.endYear)

  return { result, finalLayers }
}

export function calculateWithdrawalDuration(withdrawalResult: WithdrawalResult, startYear: number): number | null {
  const years = Object.keys(withdrawalResult)
    .map(Number)
    .sort((a: number, b: number) => a - b)

  for (const year of years) {
    if (withdrawalResult[year].endkapital <= 0) {
      return year - startYear + 1
    }
  }

  return null
}
