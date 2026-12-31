import type { WithdrawalFrequency } from '@domain/types/withdrawal'
import { calculateRMDWithdrawal } from '../rmd-tables'
import type {
  BaseWithdrawalParams,
  BucketStrategyConfig,
  DynamicWithdrawalConfig,
  InflationConfig,
  KapitalerhaltConfig,
  KapitalverzehrConfig,
  MonthlyWithdrawalConfig,
  RMDConfig,
  SteueroptimierteEntnahmeConfig,
  WithdrawalStrategy,
} from './types'
import { DEFAULT_TAX_RATES } from '../tax-constants'

/**
 * Helper function: Initialize cash cushion for bucket strategy
 */
export function initializeCashCushion(strategy: WithdrawalStrategy, bucketConfig?: BucketStrategyConfig): number {
  return strategy === 'bucket_strategie' && bucketConfig ? bucketConfig.initialCashCushion : 0
}

/**
 * Calculate withdrawal rate for bucket strategy
 */
function getBucketStrategyRate(bucketConfig: BucketStrategyConfig): number {
  switch (bucketConfig.subStrategy) {
    case '4prozent':
      return 0.04
    case '3prozent':
      return 0.03
    case 'variabel_prozent':
      return bucketConfig.variabelProzent ? bucketConfig.variabelProzent / 100 : 0.04
    case 'dynamisch':
      return bucketConfig.dynamischBasisrate ? bucketConfig.dynamischBasisrate / 100 : 0.04
    default:
      return bucketConfig.baseWithdrawalRate
  }
}

/**
 * Calculates the annual withdrawal amount for bucket strategy.
 * Handles different sub-strategies including monthly fixed and percentage-based withdrawals.
 *
 * @param initialStartingCapital - Starting capital at beginning of withdrawal phase
 * @param bucketConfig - Bucket strategy configuration with sub-strategy details
 * @returns Annual withdrawal amount based on bucket strategy configuration
 */
function calculateBucketStrategyAmount(initialStartingCapital: number, bucketConfig: BucketStrategyConfig): number {
  if (bucketConfig.subStrategy === 'monatlich_fest') {
    return bucketConfig.monatlicheBetrag ? bucketConfig.monatlicheBetrag * 12 : initialStartingCapital * 0.04
  }

  const rate = getBucketStrategyRate(bucketConfig)
  return initialStartingCapital * rate
}

/**
 * Helper function: Calculate RMD withdrawal amount
 */
function calculateRMDAmount(initialStartingCapital: number, rmdConfig: RMDConfig): number {
  return calculateRMDWithdrawal(
    initialStartingCapital,
    rmdConfig.startAge,
    rmdConfig.lifeExpectancyTable,
    rmdConfig.customLifeExpectancy,
  )
}

/**
 * Helper function: Calculate capital preservation withdrawal amount
 */
function calculateKapitalerhaltAmount(
  initialStartingCapital: number,
  kapitalerhaltConfig: KapitalerhaltConfig,
): number {
  const realReturnRate = kapitalerhaltConfig.nominalReturn - kapitalerhaltConfig.inflationRate
  return initialStartingCapital * realReturnRate
}

/**
 * Helper function: Calculate capital depletion (Kapitalverzehr) withdrawal amount
 *
 * This strategy calculates withdrawals to completely deplete capital by a target age.
 * Uses the present value of annuity formula to determine appropriate withdrawal amounts.
 *
 * @param currentCapital - Current portfolio value
 * @param kapitalverzehrConfig - Configuration including target age and safety buffer
 * @param expectedReturn - Expected annual return rate (e.g., 0.05 for 5%)
 * @param currentYear - Current year in the simulation
 * @param birthYear - Birth year of the person (for age calculation)
 * @returns Annual withdrawal amount
 */
export function calculateKapitalverzehrAmount(
  currentCapital: number,
  kapitalverzehrConfig: KapitalverzehrConfig,
  expectedReturn: number,
  currentYear: number,
  birthYear: number,
): number {
  const currentAge = currentYear - birthYear
  const targetAge = kapitalverzehrConfig.targetAge + kapitalverzehrConfig.safetyBuffer
  const yearsRemaining = Math.max(1, targetAge - currentAge)

  // If we're past target age, withdraw a higher percentage as safety measure
  if (yearsRemaining <= 1) {
    return currentCapital * 0.5 // Withdraw 50% per year in final years
  }

  // Use present value of annuity formula to calculate withdrawal amount
  // PMT = PV * (r * (1 + r)^n) / ((1 + r)^n - 1)
  // Where: PV = present value (currentCapital), r = return rate, n = years remaining
  let withdrawalAmount: number

  if (expectedReturn === 0) {
    // Simple case: no return, just divide equally
    withdrawalAmount = currentCapital / yearsRemaining
  } else {
    // Standard annuity formula
    const onePlusR = 1 + expectedReturn
    const onePlusRtoN = Math.pow(onePlusR, yearsRemaining)
    withdrawalAmount = (currentCapital * (expectedReturn * onePlusRtoN)) / (onePlusRtoN - 1)
  }

  // Apply optional min/max constraints
  const minRate = kapitalverzehrConfig.minWithdrawalRate || 0.01 // Min 1% per year
  const maxRate = kapitalverzehrConfig.maxWithdrawalRate || 0.2 // Max 20% per year

  const minAmount = currentCapital * minRate
  const maxAmount = currentCapital * maxRate

  return Math.max(minAmount, Math.min(maxAmount, withdrawalAmount))
}

/**
 * Calculate monthly fixed withdrawal amount (helper for base calculation)
 */
function calculateMonthlyFixedAmount(strategy: WithdrawalStrategy, monthlyConfig?: MonthlyWithdrawalConfig): number {
  if (strategy === 'monatlich_fest' && monthlyConfig) {
    return monthlyConfig.monthlyAmount * 12
  }
  return 0
}

/**
 * Calculate percentage-based withdrawal amount
 */
function calculatePercentageWithdrawal(initialStartingCapital: number, customPercentage?: number): number {
  if (customPercentage === undefined) throw new Error('Custom percentage required')
  return initialStartingCapital * customPercentage
}

/**
 * Calculate dynamic withdrawal amount
 */
function calculateDynamicWithdrawal(initialStartingCapital: number, dynamicConfig?: DynamicWithdrawalConfig): number {
  if (!dynamicConfig) throw new Error('Dynamic config required')
  return initialStartingCapital * dynamicConfig.baseWithdrawalRate
}

/**
 * Get default steueroptimiert config
 */
function getDefaultSteueroptimierteConfig(): SteueroptimierteEntnahmeConfig {
  return {
    baseWithdrawalRate: 0.04,
    targetTaxRate: DEFAULT_TAX_RATES.KAPITALERTRAGSTEUER,
    optimizationMode: 'balanced' as const,
    freibetragUtilizationTarget: 0.85,
    rebalanceFrequency: 'yearly' as const,
  }
}

/**
 * Calculate steueroptimiert withdrawal amount
 */
function calculateSteueroptimierteWithdrawal(
  initialStartingCapital: number,
  steueroptimierteEntnahmeConfig?: SteueroptimierteEntnahmeConfig,
): number {
  const config = steueroptimierteEntnahmeConfig || getDefaultSteueroptimierteConfig()
  return initialStartingCapital * config.baseWithdrawalRate
}

/**
 * Calculate standard 3% or 4% rule withdrawal
 */
function calculateStandardRuleWithdrawal(strategy: WithdrawalStrategy, initialStartingCapital: number): number {
  const withdrawalRate = strategy === '4prozent' ? 0.04 : 0.03
  return initialStartingCapital * withdrawalRate
}

/**
 * Retrieves the appropriate withdrawal calculator function for a given strategy.
 * Maps each withdrawal strategy to its specific calculation logic.
 *
 * @param strategy - The withdrawal strategy type
 * @param params - Base withdrawal parameters containing config for all strategies
 * @returns Function that calculates the withdrawal amount for the strategy
 */
function getWithdrawalCalculator(strategy: WithdrawalStrategy, params: BaseWithdrawalParams) {
  const strategies = {
    monatlich_fest: () => {
      if (!params.monthlyConfig) throw new Error('Monthly config required')
      return calculateMonthlyFixedAmount(strategy, params.monthlyConfig)
    },
    variabel_prozent: () => calculatePercentageWithdrawal(params.initialStartingCapital, params.customPercentage),
    dynamisch: () => calculateDynamicWithdrawal(params.initialStartingCapital, params.dynamicConfig),
    bucket_strategie: () => {
      if (!params.bucketConfig) throw new Error('Bucket strategy config required')
      return calculateBucketStrategyAmount(params.initialStartingCapital, params.bucketConfig)
    },
    rmd: () => {
      if (!params.rmdConfig) throw new Error('RMD config required')
      return calculateRMDAmount(params.initialStartingCapital, params.rmdConfig)
    },
    kapitalerhalt: () => {
      if (!params.kapitalerhaltConfig) throw new Error('Kapitalerhalt config required')
      return calculateKapitalerhaltAmount(params.initialStartingCapital, params.kapitalerhaltConfig)
    },
    kapitalverzehr: () => {
      // Kapitalverzehr is recalculated per year, but provide a default base calculation
      // Using 4% as initial base (will be overridden with actual calculation per year)
      return params.initialStartingCapital * 0.04
    },
    steueroptimiert: () =>
      calculateSteueroptimierteWithdrawal(params.initialStartingCapital, params.steueroptimierteEntnahmeConfig),
  }

  return (
    strategies[strategy as keyof typeof strategies] ||
    (() => calculateStandardRuleWithdrawal(strategy, params.initialStartingCapital))
  )
}

/**
 * Calculates the base withdrawal amount before any adjustments.
 * Delegates to strategy-specific calculator functions.
 *
 * @param params - Base withdrawal parameters containing strategy and configuration
 * @returns The base annual withdrawal amount for the configured strategy
 */
export function calculateBaseWithdrawalAmount(params: BaseWithdrawalParams): number {
  const calculator = getWithdrawalCalculator(params.strategy, params)
  return calculator()
}

/**
 * Calculate dynamic strategy adjustment
 */
function calculateDynamicStrategyAdjustment(
  annualWithdrawal: number,
  previousReturn: number,
  dynamicConfig: DynamicWithdrawalConfig,
): number {
  if (previousReturn > dynamicConfig.upperThresholdReturn) {
    return annualWithdrawal * dynamicConfig.upperThresholdAdjustment
  }
  if (previousReturn < dynamicConfig.lowerThresholdReturn) {
    return annualWithdrawal * dynamicConfig.lowerThresholdAdjustment
  }
  return 0
}

/**
 * Check if bucket dynamic config is valid
 */
function hasBucketDynamicConfig(bucketConfig: BucketStrategyConfig): boolean {
  return (
    bucketConfig.dynamischObereSchwell !== undefined &&
    bucketConfig.dynamischUntereSchwell !== undefined &&
    bucketConfig.dynamischObereAnpassung !== undefined &&
    bucketConfig.dynamischUntereAnpassung !== undefined
  )
}

/**
 * Calculate bucket dynamic adjustment
 */
function calculateBucketDynamicAdjustment(
  annualWithdrawal: number,
  previousReturn: number,
  bucketConfig: BucketStrategyConfig,
): number {
  if (!hasBucketDynamicConfig(bucketConfig)) {
    return 0
  }

  const upperThreshold = bucketConfig.dynamischObereSchwell! / 100
  const lowerThreshold = bucketConfig.dynamischUntereSchwell! / 100
  const upperAdjustment = bucketConfig.dynamischObereAnpassung! / 100
  const lowerAdjustment = bucketConfig.dynamischUntereAnpassung! / 100

  if (previousReturn > upperThreshold) {
    return annualWithdrawal * upperAdjustment
  }
  if (previousReturn < lowerThreshold) {
    return annualWithdrawal * lowerAdjustment
  }
  return 0
}

/**
 * Helper function: Calculate dynamic withdrawal adjustments
 */
export function calculateDynamicAdjustment(
  strategy: WithdrawalStrategy,
  annualWithdrawal: number,
  year: number,
  yearlyGrowthRates: Record<number, number>,
  dynamicConfig?: DynamicWithdrawalConfig,
  bucketConfig?: BucketStrategyConfig,
): { adjustment: number; previousReturn: number | undefined } {
  const previousYear = year - 1
  const previousReturn = yearlyGrowthRates[previousYear]

  if (previousReturn === undefined) {
    return { adjustment: 0, previousReturn: undefined }
  }

  if (strategy === 'dynamisch' && dynamicConfig) {
    const adjustment = calculateDynamicStrategyAdjustment(annualWithdrawal, previousReturn, dynamicConfig)
    return { adjustment, previousReturn }
  }

  if (strategy === 'bucket_strategie' && bucketConfig && bucketConfig.subStrategy === 'dynamisch') {
    const adjustment = calculateBucketDynamicAdjustment(annualWithdrawal, previousReturn, bucketConfig)
    return { adjustment, previousReturn }
  }

  return { adjustment: 0, previousReturn }
}

/**
 * Helper function: Handle bucket strategy withdrawal decision
 */
export function processBucketStrategyWithdrawal(
  strategy: WithdrawalStrategy,
  bucketConfig: BucketStrategyConfig | undefined,
  cashCushion: number,
  entnahme: number,
  returnRate: number,
): { bucketUsed: 'portfolio' | 'cash' | undefined; updatedCashCushion: number } {
  let bucketUsed: 'portfolio' | 'cash' | undefined
  let updatedCashCushion = cashCushion

  if (strategy === 'bucket_strategie' && bucketConfig) {
    if (returnRate >= 0) {
      bucketUsed = 'portfolio'
    } else {
      if (cashCushion >= entnahme) {
        bucketUsed = 'cash'
        updatedCashCushion -= entnahme
      } else {
        bucketUsed = 'portfolio'
      }
    }
  }

  return { bucketUsed, updatedCashCushion }
}

/**
 * Calculate adjusted monthly amount with inflation
 */
function calculateAdjustedMonthlyAmount(
  monthlyConfig: MonthlyWithdrawalConfig,
  inflationConfig: InflationConfig | undefined,
  year: number | undefined,
  startYear: number | undefined,
): number {
  if (!inflationConfig?.inflationRate || year === undefined || startYear === undefined) {
    return monthlyConfig.monthlyAmount
  }
  const yearsPassed = year - startYear
  return monthlyConfig.monthlyAmount * Math.pow(1 + inflationConfig.inflationRate, yearsPassed)
}

/**
 * Calculate monthly withdrawal amount
 */
function getMonthlyAmount(
  strategy: WithdrawalStrategy,
  withdrawalFrequency: WithdrawalFrequency,
  entnahme: number,
  monthlyConfig: MonthlyWithdrawalConfig | undefined,
  inflationConfig: InflationConfig | undefined,
  year: number | undefined,
  startYear: number | undefined,
): number | undefined {
  if (strategy === 'monatlich_fest' && monthlyConfig) {
    return calculateAdjustedMonthlyAmount(monthlyConfig, inflationConfig, year, startYear)
  }
  if (withdrawalFrequency === 'monthly') {
    return entnahme / 12
  }
  return undefined
}

/**
 * Calculates the effective annual withdrawal for monthly withdrawal frequency.
 * Adjusts for investment returns earned during the year while making monthly withdrawals.
 *
 * @param entnahme - The total annual withdrawal amount
 * @param returnRate - The annual return rate as decimal (e.g., 0.05 for 5%)
 * @returns The effective withdrawal amount accounting for monthly timing of withdrawals
 */
function calculateMonthlyEffectiveWithdrawal(entnahme: number, returnRate: number): number {
  const monthlyReturn = Math.pow(1 + returnRate, 1 / 12) - 1
  let monthlyPresentValue = 0
  for (let month = 1; month <= 12; month++) {
    monthlyPresentValue += entnahme / 12 / Math.pow(1 + monthlyReturn, month - 1)
  }
  return monthlyPresentValue
}

export function calculateMonthlyWithdrawal(
  strategy: WithdrawalStrategy,
  withdrawalFrequency: WithdrawalFrequency,
  entnahme: number,
  returnRate: number,
  monthlyConfig?: MonthlyWithdrawalConfig,
  inflationConfig?: InflationConfig,
  year?: number,
  startYear?: number,
): { effectiveWithdrawal: number; monthlyAmount: number | undefined } {
  const monthlyAmount = getMonthlyAmount(
    strategy,
    withdrawalFrequency,
    entnahme,
    monthlyConfig,
    inflationConfig,
    year,
    startYear,
  )

  const effectiveWithdrawal =
    withdrawalFrequency === 'monthly' ? calculateMonthlyEffectiveWithdrawal(entnahme, returnRate) : entnahme

  return { effectiveWithdrawal, monthlyAmount }
}

