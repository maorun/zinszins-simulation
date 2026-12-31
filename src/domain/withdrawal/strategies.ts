import { calculateRMDWithdrawal } from '../rmd-tables'
import type {
  AdjustedWithdrawalParams,
  AdjustedWithdrawalResult,
  BucketStrategyConfig,
  DynamicWithdrawalConfig,
  InflationConfig,
  KapitalverzehrConfig,
  MutableLayer,
  RMDConfig,
  SteueroptimierteEntnahmeConfig,
  WithdrawalStrategy,
} from './types'

export {
  initializeCashCushion,
  calculateBaseWithdrawalAmount,
  processBucketStrategyWithdrawal,
  calculateMonthlyWithdrawal,
} from './bucket-and-base-strategies'
import { calculateKapitalverzehrAmount, calculateDynamicAdjustment } from './bucket-and-base-strategies'

export interface ProcessCashCushionRefillParams {
  strategy: WithdrawalStrategy
  bucketConfig: BucketStrategyConfig | undefined
  returnRate: number
  capitalAtStartOfYear: number
  capitalAtEndOfYear: number
  bucketUsed: 'portfolio' | 'cash' | undefined
  entnahme: number
  cashCushion: number
  mutableLayers: MutableLayer[]
}

/**
 * Helper function: Process bucket strategy cash cushion refill
 */
export function processCashCushionRefill(
  params: ProcessCashCushionRefillParams,
): { refillAmount: number; updatedCashCushion: number } {
  const {
    strategy,
    bucketConfig,
    returnRate,
    capitalAtStartOfYear,
    capitalAtEndOfYear,
    bucketUsed,
    entnahme,
    cashCushion,
    mutableLayers,
  } = params
  let refillAmount = 0
  let updatedCashCushion = cashCushion

  if (strategy === 'bucket_strategie' && bucketConfig && returnRate > 0) {
    const capitalGain = capitalAtEndOfYear - (capitalAtStartOfYear - (bucketUsed === 'portfolio' ? entnahme : 0))

    if (capitalGain > bucketConfig.refillThreshold) {
      const excessGain = capitalGain - bucketConfig.refillThreshold
      refillAmount = excessGain * bucketConfig.refillPercentage

      if (refillAmount > 0 && capitalAtEndOfYear > refillAmount) {
        // Proportionally reduce each layer's value
        const totalPortfolioValue = capitalAtEndOfYear
        mutableLayers.forEach(layer => {
          if (layer.currentValue > 0 && totalPortfolioValue > 0) {
            const layerProportion = layer.currentValue / totalPortfolioValue
            const layerReduction = refillAmount * layerProportion
            layer.currentValue -= layerReduction
          }
        })
        updatedCashCushion += refillAmount
      }
    }
  }

  return { refillAmount, updatedCashCushion }
}

/**
 * Helper function: Apply inflation adjustment to withdrawal
 */
function applyInflationAdjustment(
  baseWithdrawalAmount: number,
  year: number,
  startYear: number,
  inflationConfig: InflationConfig | undefined,
): { adjustedWithdrawal: number; inflationAnpassung: number } {
  if (!inflationConfig?.inflationRate) {
    return { adjustedWithdrawal: baseWithdrawalAmount, inflationAnpassung: 0 }
  }

  const yearsPassed = year - startYear
  const inflationAnpassung = baseWithdrawalAmount * (Math.pow(1 + inflationConfig.inflationRate, yearsPassed) - 1)
  return { adjustedWithdrawal: baseWithdrawalAmount + inflationAnpassung, inflationAnpassung }
}

/**
 * Helper function: Apply tax optimization to withdrawal
 */
function applyTaxOptimization(params: {
  strategy: WithdrawalStrategy
  capitalAtStartOfYear: number
  annualWithdrawal: number
  steueroptimierteEntnahmeConfig: SteueroptimierteEntnahmeConfig | undefined
  getFreibetragForYear: (year: number) => number
  year: number
  taxRate: number
  teilfreistellungsquote: number
}): { optimizedWithdrawal: number; steueroptimierungAnpassung: number } {
  const {
    strategy,
    capitalAtStartOfYear,
    annualWithdrawal,
    steueroptimierteEntnahmeConfig,
    getFreibetragForYear,
    year,
    taxRate,
    teilfreistellungsquote,
  } = params

  if (strategy !== 'steueroptimiert' || !steueroptimierteEntnahmeConfig) {
    return { optimizedWithdrawal: annualWithdrawal, steueroptimierungAnpassung: 0 }
  }

  const currentFreibetrag = getFreibetragForYear(year)
  const targetFreibetragUtilization = steueroptimierteEntnahmeConfig.freibetragUtilizationTarget || 0.85

  const taxEfficientWithdrawal = calculateTaxOptimizedWithdrawal(
    capitalAtStartOfYear,
    annualWithdrawal,
    currentFreibetrag,
    targetFreibetragUtilization,
    taxRate,
    teilfreistellungsquote,
    steueroptimierteEntnahmeConfig,
  )

  const steueroptimierungAnpassung = taxEfficientWithdrawal - annualWithdrawal
  return { optimizedWithdrawal: taxEfficientWithdrawal, steueroptimierungAnpassung }
}

/**
 * Helper function: Calculate adjusted withdrawal amount for the year
 * Handles strategies that need per-year recalculation (RMD, Kapitalverzehr)
 */
function calculateRMDWithdrawalAmount(params: {
  strategy: WithdrawalStrategy
  baseWithdrawalAmount: number
  capitalAtStartOfYear: number
  year: number
  startYear: number
  rmdConfig: RMDConfig | undefined
  kapitalverzehrConfig: KapitalverzehrConfig | undefined
  birthYear: number | undefined
  expectedReturn: number
}): number {
  const {
    strategy,
    baseWithdrawalAmount,
    capitalAtStartOfYear,
    year,
    startYear,
    rmdConfig,
    kapitalverzehrConfig,
    birthYear,
    expectedReturn,
  } = params

  if (strategy === 'rmd' && rmdConfig) {
    const yearsSinceStart = year - startYear
    const currentAge = rmdConfig.startAge + yearsSinceStart
    return calculateRMDWithdrawal(
      capitalAtStartOfYear,
      currentAge,
      rmdConfig.lifeExpectancyTable,
      rmdConfig.customLifeExpectancy,
    )
  }

  if (strategy === 'kapitalverzehr') {
    if (!kapitalverzehrConfig) {
      throw new Error('Kapitalverzehr strategy requires kapitalverzehrConfig')
    }
    if (!birthYear) {
      throw new Error('Kapitalverzehr strategy requires birthYear for age calculation')
    }
    return calculateKapitalverzehrAmount(
      capitalAtStartOfYear,
      kapitalverzehrConfig,
      expectedReturn,
      year,
      birthYear,
    )
  }

  return baseWithdrawalAmount
}

interface ApplyWithdrawalAdjustmentsParams {
  strategy: WithdrawalStrategy
  baseAmount: number
  rmdAmount: number
  year: number
  startYear: number
  yearlyGrowthRates: Record<number, number>
  inflationConfig: InflationConfig | undefined
  dynamicConfig: DynamicWithdrawalConfig | undefined
  bucketConfig: BucketStrategyConfig | undefined
  rmdConfig: RMDConfig | undefined
  kapitalverzehrConfig: KapitalverzehrConfig | undefined
}

function applyWithdrawalAdjustments({
  strategy,
  baseAmount,
  rmdAmount,
  year,
  startYear,
  yearlyGrowthRates,
  inflationConfig,
  dynamicConfig,
  bucketConfig,
  rmdConfig,
  kapitalverzehrConfig,
}: ApplyWithdrawalAdjustmentsParams): {
  withdrawal: number
  inflationAnpassung: number
  dynamischeAnpassung: number
  vorjahresRendite: number | undefined
} {

  const { adjustedWithdrawal: withdrawalAfterInflation, inflationAnpassung } = applyInflationAdjustment(
    baseAmount,
    year,
    startYear,
    inflationConfig,
  )

  // RMD and Kapitalverzehr strategies calculate their own withdrawal amounts
  let withdrawal =
    (strategy === 'rmd' && rmdConfig) || (strategy === 'kapitalverzehr' && kapitalverzehrConfig)
      ? rmdAmount
      : withdrawalAfterInflation

  const { adjustment: dynamischeAnpassung, previousReturn: vorjahresRendite } = calculateDynamicAdjustment(
    strategy,
    withdrawal,
    year,
    yearlyGrowthRates,
    dynamicConfig,
    bucketConfig,
  )

  withdrawal += dynamischeAnpassung

  return { withdrawal, inflationAnpassung, dynamischeAnpassung, vorjahresRendite }
}

export function calculateAdjustedWithdrawal(params: AdjustedWithdrawalParams): AdjustedWithdrawalResult {
  // Get expected return for the current year (needed for kapitalverzehr calculation)
  const expectedReturn = params.yearlyGrowthRates[params.year] || 0

  const rmdAmount = calculateRMDWithdrawalAmount({
    strategy: params.strategy,
    baseWithdrawalAmount: params.baseWithdrawalAmount,
    capitalAtStartOfYear: params.capitalAtStartOfYear,
    year: params.year,
    startYear: params.startYear,
    rmdConfig: params.rmdConfig,
    kapitalverzehrConfig: params.kapitalverzehrConfig,
    birthYear: params.birthYear,
    expectedReturn,
  })

  const { withdrawal, inflationAnpassung, dynamischeAnpassung, vorjahresRendite } = applyWithdrawalAdjustments({
    strategy: params.strategy,
    baseAmount: params.baseWithdrawalAmount,
    rmdAmount,
    year: params.year,
    startYear: params.startYear,
    yearlyGrowthRates: params.yearlyGrowthRates,
    inflationConfig: params.inflationConfig,
    dynamicConfig: params.dynamicConfig,
    bucketConfig: params.bucketConfig,
    rmdConfig: params.rmdConfig,
    kapitalverzehrConfig: params.kapitalverzehrConfig,
  })

  const { optimizedWithdrawal, steueroptimierungAnpassung } = applyTaxOptimization({
    strategy: params.strategy,
    capitalAtStartOfYear: params.capitalAtStartOfYear,
    annualWithdrawal: withdrawal,
    steueroptimierteEntnahmeConfig: params.steueroptimierteEntnahmeConfig,
    getFreibetragForYear: params.getFreibetragForYear,
    year: params.year,
    taxRate: params.taxRate,
    teilfreistellungsquote: params.teilfreistellungsquote,
  })

  return {
    annualWithdrawal: optimizedWithdrawal,
    inflationAnpassung,
    dynamischeAnpassung,
    vorjahresRendite,
    steueroptimierungAnpassung,
  }
}

// Helper: Validate tax optimization inputs
function areOptimizationInputsValid(capitalAtStartOfYear: number, baseWithdrawalAmount: number): boolean {
  return capitalAtStartOfYear > 0 && baseWithdrawalAmount > 0
}

// Helper: Calculate withdrawal for minimize_taxes mode
function calculateMinimizeTaxesWithdrawal(
  capitalAtStartOfYear: number,
  baseWithdrawalAmount: number,
  targetFreibetragUsage: number,
  taxRate: number,
  teilfreistellungsquote: number,
): number {
  const taxableRate = 1 - teilfreistellungsquote

  if (taxableRate <= 0 || taxRate <= 0) {
    return Math.min(capitalAtStartOfYear, baseWithdrawalAmount)
  }

  const maxTaxFreeWithdrawal = targetFreibetragUsage / (taxableRate * taxRate)
  const minWithdrawal = baseWithdrawalAmount * 0.8
  const maxWithdrawal = Math.min(capitalAtStartOfYear, baseWithdrawalAmount * 1.2)

  const result = Math.max(minWithdrawal, Math.min(maxWithdrawal, maxTaxFreeWithdrawal || baseWithdrawalAmount))
  return isNaN(result) ? baseWithdrawalAmount : result
}

// Helper: Calculate withdrawal for maximize_after_tax mode
function calculateMaximizeAfterTaxWithdrawal(
  capitalAtStartOfYear: number,
  baseWithdrawalAmount: number,
  availableFreibetrag: number,
  taxRate: number,
  teilfreistellungsquote: number,
): number {
  const optimalWithdrawal = findOptimalAfterTaxWithdrawal(
    capitalAtStartOfYear,
    baseWithdrawalAmount,
    availableFreibetrag,
    taxRate,
    teilfreistellungsquote,
  )

  const result = Math.max(baseWithdrawalAmount * 0.8, Math.min(capitalAtStartOfYear, optimalWithdrawal))
  return isNaN(result) ? baseWithdrawalAmount : result
}

// Helper: Calculate withdrawal for balanced mode
function calculateBalancedWithdrawal(
  capitalAtStartOfYear: number,
  baseWithdrawalAmount: number,
  availableFreibetrag: number,
  targetFreibetragUsage: number,
): number {
  const taxEfficientAdjustment =
    availableFreibetrag > 0 ? (targetFreibetragUsage - availableFreibetrag * 0.5) / availableFreibetrag : 0
  const adjustmentFactor = 1 + taxEfficientAdjustment * 0.1

  const adjustedWithdrawal = baseWithdrawalAmount * Math.max(0.9, Math.min(1.1, adjustmentFactor))
  const result = Math.min(capitalAtStartOfYear, adjustedWithdrawal)
  return isNaN(result) ? baseWithdrawalAmount : result
}

/**
 * Calculate tax-optimized withdrawal amount for a given year
 * This function attempts to minimize taxes by optimizing the withdrawal amount
 * considering German tax rules like Freibetrag and Vorabpauschale
 */
function calculateTaxOptimizedWithdrawal(
  capitalAtStartOfYear: number,
  baseWithdrawalAmount: number,
  availableFreibetrag: number,
  targetFreibetragUtilization: number,
  taxRate: number,
  teilfreistellungsquote: number,
  config: SteueroptimierteEntnahmeConfig,
): number {
  if (!areOptimizationInputsValid(capitalAtStartOfYear, baseWithdrawalAmount)) {
    return baseWithdrawalAmount || 0
  }

  const targetFreibetragUsage = availableFreibetrag * targetFreibetragUtilization

  switch (config.optimizationMode) {
    case 'minimize_taxes':
      return calculateMinimizeTaxesWithdrawal(
        capitalAtStartOfYear,
        baseWithdrawalAmount,
        targetFreibetragUsage,
        taxRate,
        teilfreistellungsquote,
      )

    case 'maximize_after_tax':
      return calculateMaximizeAfterTaxWithdrawal(
        capitalAtStartOfYear,
        baseWithdrawalAmount,
        availableFreibetrag,
        taxRate,
        teilfreistellungsquote,
      )

    case 'balanced':
    default:
      return calculateBalancedWithdrawal(
        capitalAtStartOfYear,
        baseWithdrawalAmount,
        availableFreibetrag,
        targetFreibetragUsage,
      )
  }
}

/**
 * Calculate after-tax amount for a given withdrawal
 */
function calculateAfterTaxAmount(
  amount: number,
  taxRate: number,
  teilfreistellungsquote: number,
  availableFreibetrag: number,
): number {
  const taxableAmount = Math.max(0, amount * (1 - teilfreistellungsquote) - availableFreibetrag)
  const tax = taxableAmount * taxRate
  return amount - tax
}

/**
 * Generate test withdrawal amounts
 */
function generateTestWithdrawalAmounts(baseWithdrawalAmount: number, capitalAtStartOfYear: number): number[] {
  return [
    baseWithdrawalAmount * 0.8,
    baseWithdrawalAmount * 0.9,
    baseWithdrawalAmount,
    baseWithdrawalAmount * 1.1,
    baseWithdrawalAmount * 1.2,
  ].filter(amount => amount > 0 && amount <= capitalAtStartOfYear)
}

/**
 * Validate withdrawal optimization inputs
 */
function areWithdrawalInputsValid(capitalAtStartOfYear: number, baseWithdrawalAmount: number): boolean {
  return baseWithdrawalAmount > 0 && capitalAtStartOfYear > 0
}

/**
 * Find best amount from test amounts
 */
function findBestWithdrawalAmount(
  testAmounts: number[],
  baseWithdrawalAmount: number,
  taxRate: number,
  teilfreistellungsquote: number,
  availableFreibetrag: number,
): number {
  let bestAmount = baseWithdrawalAmount
  let bestAfterTax = 0

  for (const amount of testAmounts) {
    const afterTaxAmount = calculateAfterTaxAmount(amount, taxRate, teilfreistellungsquote, availableFreibetrag)

    if (afterTaxAmount > bestAfterTax) {
      bestAfterTax = afterTaxAmount
      bestAmount = amount
    }
  }

  return bestAmount
}

/**
 * Find optimal withdrawal amount that maximizes after-tax income
 * This is a simplified implementation - real optimization would use more sophisticated algorithms
 */
function findOptimalAfterTaxWithdrawal(
  capitalAtStartOfYear: number,
  baseWithdrawalAmount: number,
  availableFreibetrag: number,
  taxRate: number,
  teilfreistellungsquote: number,
): number {
  // Validate inputs
  if (!areWithdrawalInputsValid(capitalAtStartOfYear, baseWithdrawalAmount)) {
    return baseWithdrawalAmount || 0
  }

  const testAmounts = generateTestWithdrawalAmounts(baseWithdrawalAmount, capitalAtStartOfYear)

  if (testAmounts.length === 0) {
    return Math.min(capitalAtStartOfYear, baseWithdrawalAmount)
  }

  const bestAmount = findBestWithdrawalAmount(
    testAmounts,
    baseWithdrawalAmount,
    taxRate,
    teilfreistellungsquote,
    availableFreibetrag,
  )

  return isNaN(bestAmount) ? baseWithdrawalAmount : bestAmount
}
