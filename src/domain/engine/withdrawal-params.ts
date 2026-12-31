/**
 * Assembly of the parameters of `calculateWithdrawal`.
 *
 * This is the one place that translates a `SimulationConfig` (and a comparison strategy)
 * into the parameters of the withdrawal calculation. `run-plan.ts` calls these functions.
 * A new withdrawal setting is added here only.
 */

import type { StatutoryPensionConfig, CoupleStatutoryPensionConfig } from '@domain/statutory-pension'
import type { CalculateWithdrawalParams } from '@domain/withdrawal'
import type { HealthCareInsuranceConfig } from '@domain/health-care-insurance'
import type { OtherIncomeConfiguration } from '@domain/other-income'
import type { MultiAssetPortfolioConfig } from '@domain/multi-asset-portfolio'
import type { ReturnConfiguration } from '@domain/types/returns'
import type { SimulationConfig } from '@domain/types/simulation-config'
import type { ComparisonStrategy, WithdrawalConfiguration, WithdrawalFormValue } from '@domain/types/withdrawal'
import { createPlanningModeAwareFreibetragPerYear } from '@domain/freibetrag-calculation'
import { getGrundfreibetragForYear } from '@domain/tax-years'
import { DEFAULT_TAX_RATES } from '../tax-constants'

export type LifeExpectancyTable = 'german_2020_22' | 'german_male_2020_22' | 'german_female_2020_22' | 'custom'

/**
 * Determine the effective life expectancy table based on planning mode and gender
 */
export function getEffectiveLifeExpectancyTable(
  lifeExpectancyTable: LifeExpectancyTable,
  planningMode: 'individual' | 'couple',
  gender?: 'male' | 'female',
): LifeExpectancyTable {
  if (lifeExpectancyTable === 'custom') {
    return 'custom'
  }

  // For individual planning with gender selection, use gender-specific table
  if (planningMode === 'individual' && gender) {
    return gender === 'male' ? 'german_male_2020_22' : 'german_female_2020_22'
  }

  // For couple planning or when no gender is selected, use the selected table
  return lifeExpectancyTable
}

// ---------------------------------------------------------------------------
// Statutory pension
// ---------------------------------------------------------------------------

/**
 * Combine both pensions of a couple into a single equivalent pension
 */
function getCombinedPensionConfig(
  person1: StatutoryPensionConfig,
  person2: StatutoryPensionConfig,
): StatutoryPensionConfig {
  const earlierStartYear = Math.min(person1.startYear, person2.startYear)

  return {
    enabled: true,
    startYear: earlierStartYear,
    monthlyAmount: person1.monthlyAmount + person2.monthlyAmount,
    annualIncreaseRate: (person1.annualIncreaseRate + person2.annualIncreaseRate) / 2,
    taxablePercentage: (person1.taxablePercentage + person2.taxablePercentage) / 2,
    retirementAge: Math.min(person1.retirementAge || 67, person2.retirementAge || 67),
  }
}

/**
 * Determine which person's pension config to use
 */
function selectSinglePensionConfig(
  person1: StatutoryPensionConfig,
  person2: StatutoryPensionConfig,
): StatutoryPensionConfig | null {
  if (person1.enabled && !person2.enabled) return person1
  if (!person1.enabled && person2.enabled) return person2
  return null
}

function getCouplePensionConfig(
  person1: StatutoryPensionConfig,
  person2: StatutoryPensionConfig,
): StatutoryPensionConfig | null {
  // If neither person has pension enabled, return null
  if (!person1.enabled && !person2.enabled) return null

  // If only one person has pension, return that config
  const singleConfig = selectSinglePensionConfig(person1, person2)
  if (singleConfig) return singleConfig

  // If both have pensions, combine them
  return getCombinedPensionConfig(person1, person2)
}

export interface ConvertCoupleToLegacyConfigParams {
  coupleConfig: CoupleStatutoryPensionConfig
  planningMode: 'individual' | 'couple'
}

/**
 * Convert couple statutory pension config to legacy single config for backward compatibility
 */
export function convertCoupleToLegacyConfig(params: ConvertCoupleToLegacyConfigParams): StatutoryPensionConfig | null {
  const { coupleConfig, planningMode } = params

  if (!coupleConfig || !coupleConfig.enabled) return null

  if (planningMode === 'individual' && coupleConfig.individual) {
    return coupleConfig.individual
  }

  if (planningMode === 'couple' && coupleConfig.couple) {
    const { person1, person2 } = coupleConfig.couple
    return getCouplePensionConfig(person1, person2)
  }

  return null
}

/**
 * The statutory pension that applies to the withdrawal phase.
 * The couple configuration wins over the legacy single configuration.
 */
export function getEffectiveStatutoryPensionConfig(
  config: Pick<SimulationConfig, 'coupleStatutoryPensionConfig' | 'statutoryPensionConfig' | 'planningMode'>,
): StatutoryPensionConfig | null | undefined {
  return config.coupleStatutoryPensionConfig
    ? convertCoupleToLegacyConfig({
        coupleConfig: config.coupleStatutoryPensionConfig,
        planningMode: config.planningMode ?? 'individual',
      })
    : config.statutoryPensionConfig
}

// ---------------------------------------------------------------------------
// Return configuration and tax allowance of the withdrawal phase
// ---------------------------------------------------------------------------

export interface BuildWithdrawalReturnConfigParams {
  withdrawalReturnMode: WithdrawalConfiguration['withdrawalReturnMode']
  withdrawalVariableReturns: WithdrawalConfiguration['withdrawalVariableReturns']
  withdrawalAverageReturn: number
  withdrawalStandardDeviation: number
  withdrawalRandomSeed?: number
  withdrawalMultiAssetConfig: MultiAssetPortfolioConfig | undefined
  formValueRendite: number
}

/**
 * Build return configuration for withdrawal phase based on selected mode
 */
export function buildWithdrawalReturnConfig(params: BuildWithdrawalReturnConfigParams): ReturnConfiguration {
  const {
    withdrawalReturnMode,
    withdrawalVariableReturns,
    withdrawalAverageReturn,
    withdrawalStandardDeviation,
    withdrawalRandomSeed,
    withdrawalMultiAssetConfig,
    formValueRendite,
  } = params

  if (withdrawalReturnMode === 'random') {
    return {
      mode: 'random',
      randomConfig: {
        averageReturn: withdrawalAverageReturn / 100,
        standardDeviation: withdrawalStandardDeviation / 100,
        seed: withdrawalRandomSeed,
      },
    }
  }

  if (withdrawalReturnMode === 'variable') {
    return {
      mode: 'variable',
      variableConfig: {
        yearlyReturns: Object.fromEntries(
          Object.entries(withdrawalVariableReturns).map(([year, rate]) => [parseInt(year), (rate as number) / 100]),
        ),
      },
    }
  }

  if (withdrawalReturnMode === 'multiasset' && withdrawalMultiAssetConfig) {
    return {
      mode: 'multiasset',
      multiAssetConfig: withdrawalMultiAssetConfig,
    }
  }

  return {
    mode: 'fixed',
    fixedRate: formValueRendite / 100,
  }
}

export interface GrundfreibetragPerYearOptions {
  /** true: use `betrag` in each year. false: use the official value of each tax year. */
  manuell: boolean
  /** Manual value per year in euro. It applies only when `manuell` is true. */
  betrag: number
  planningMode: 'individual' | 'couple'
}

/**
 * Build grundfreibetrag per year object.
 * In the official mode, each year gets the official Grundfreibetrag of that year
 * times the number of persons. In the manual mode, each year gets the manual value.
 */
export function buildGrundfreibetragPerYear(
  startOfIndependence: number,
  endOfLife: number,
  options: GrundfreibetragPerYearOptions,
): { [year: number]: number } {
  const persons = options.planningMode === 'couple' ? 2 : 1
  const grundfreibetragPerYear: { [year: number]: number } = {}
  for (let year = startOfIndependence + 1; year <= endOfLife; year++) {
    grundfreibetragPerYear[year] = options.manuell ? options.betrag : getGrundfreibetragForYear(year) * persons
  }
  return grundfreibetragPerYear
}

// ---------------------------------------------------------------------------
// Strategy configurations from the form value (screen, export and summary)
// ---------------------------------------------------------------------------

function buildMonthlyConfigFromFormValue(formValue: WithdrawalFormValue) {
  return formValue.strategie === 'monatlich_fest'
    ? {
        monthlyAmount: formValue.monatlicheBetrag,
        enableGuardrails: formValue.guardrailsAktiv,
        guardrailsThreshold: formValue.guardrailsSchwelle / 100,
      }
    : undefined
}

function buildCustomPercentageFromFormValue(formValue: WithdrawalFormValue) {
  return formValue.strategie === 'variabel_prozent' ? formValue.variabelProzent / 100 : undefined
}

function buildDynamicConfigFromFormValue(formValue: WithdrawalFormValue) {
  return formValue.strategie === 'dynamisch'
    ? {
        baseWithdrawalRate: formValue.dynamischBasisrate / 100,
        upperThresholdReturn: formValue.dynamischObereSchwell / 100,
        upperThresholdAdjustment: formValue.dynamischObereAnpassung / 100,
        lowerThresholdReturn: formValue.dynamischUntereSchwell / 100,
        lowerThresholdAdjustment: formValue.dynamischUntereAnpassung / 100,
      }
    : undefined
}

function buildBucketConfigFromFormValue(formValue: WithdrawalFormValue) {
  return formValue.strategie === 'bucket_strategie' && formValue.bucketConfig
    ? {
        initialCashCushion: formValue.bucketConfig.initialCashCushion,
        refillThreshold: formValue.bucketConfig.refillThreshold,
        refillPercentage: formValue.bucketConfig.refillPercentage,
        baseWithdrawalRate: formValue.bucketConfig.baseWithdrawalRate,
      }
    : undefined
}

function buildRMDConfigFromFormValue(
  formValue: WithdrawalFormValue,
  lifeExpectancyTable: LifeExpectancyTable,
  customLifeExpectancy: number | undefined,
) {
  return formValue.strategie === 'rmd'
    ? {
        startAge: formValue.rmdStartAge,
        lifeExpectancyTable,
        ...(customLifeExpectancy !== undefined && { customLifeExpectancy }),
      }
    : undefined
}

function buildKapitalerhaltConfigFromFormValue(formValue: WithdrawalFormValue) {
  return formValue.strategie === 'kapitalerhalt'
    ? {
        nominalReturn: formValue.kapitalerhaltNominalReturn / 100,
        inflationRate: formValue.kapitalerhaltInflationRate / 100,
      }
    : undefined
}

function buildSteueroptimierteEntnahmeConfigFromFormValue(formValue: WithdrawalFormValue) {
  return formValue.strategie === 'steueroptimiert'
    ? {
        baseWithdrawalRate: formValue.steueroptimierteEntnahmeBaseWithdrawalRate,
        targetTaxRate: formValue.steueroptimierteEntnahmeTargetTaxRate,
        optimizationMode: formValue.steueroptimierteEntnahmeOptimizationMode,
        freibetragUtilizationTarget: formValue.steueroptimierteEntnahmeFreibetragUtilizationTarget,
        rebalanceFrequency: formValue.steueroptimierteEntnahmeRebalanceFrequency,
      }
    : undefined
}

function buildAllStrategyConfigs(
  formValue: WithdrawalFormValue,
  lifeExpectancyTable: LifeExpectancyTable,
  customLifeExpectancy: number | undefined,
) {
  return {
    monthlyConfig: buildMonthlyConfigFromFormValue(formValue),
    customPercentage: buildCustomPercentageFromFormValue(formValue),
    dynamicConfig: buildDynamicConfigFromFormValue(formValue),
    bucketConfig: buildBucketConfigFromFormValue(formValue),
    rmdConfig: buildRMDConfigFromFormValue(formValue, lifeExpectancyTable, customLifeExpectancy),
    kapitalerhaltConfig: buildKapitalerhaltConfigFromFormValue(formValue),
    steueroptimierteEntnahmeConfig: buildSteueroptimierteEntnahmeConfigFromFormValue(formValue),
  }
}

function buildHealthCareInsuranceConfig(formValue: WithdrawalFormValue) {
  return formValue.healthCareInsuranceConfig
    ? {
        ...formValue.healthCareInsuranceConfig,
        insuranceType: formValue.healthCareInsuranceConfig.insuranceType || ('statutory' as const),
      }
    : undefined
}

function getGrundfreibetragOptions(config: SimulationConfig): GrundfreibetragPerYearOptions {
  return {
    // A manual mode without an amount falls back to the official value.
    manuell: (config.grundfreibetragManuell ?? false) && config.grundfreibetragBetrag !== undefined,
    betrag: config.grundfreibetragBetrag ?? 0,
    planningMode: config.planningMode ?? 'individual',
  }
}

/**
 * Tax parameters of the withdrawal calculation
 */
function buildWithdrawalTaxParams(config: SimulationConfig, withdrawal: WithdrawalConfiguration) {
  const grundfreibetragAktiv = config.grundfreibetragAktiv ?? false
  const guenstigerPruefungAktiv = config.guenstigerPruefungAktiv ?? false
  const [startOfIndependence] = config.startEnd

  // Income tax rate is only used when Grundfreibetrag is active WITHOUT Günstigerprüfung
  // When Günstigerprüfung is active, progressive tax is used automatically
  const incomeTaxRate =
    grundfreibetragAktiv && !guenstigerPruefungAktiv ? withdrawal.formValue.einkommensteuersatz / 100 : undefined

  return {
    enableGrundfreibetrag: grundfreibetragAktiv,
    grundfreibetragPerYear: grundfreibetragAktiv
      ? buildGrundfreibetragPerYear(
          startOfIndependence,
          config.endOfLife || config.startEnd[1],
          getGrundfreibetragOptions(config),
        )
      : undefined,
    incomeTaxRate,
    guenstigerPruefungAktiv,
  }
}

/**
 * Build the parameters of `calculateWithdrawal` for the configured strategy.
 * The screen, the export and the summary use this function.
 */
export function buildWithdrawalParams(
  config: SimulationConfig,
  withdrawal: WithdrawalConfiguration,
  elements: CalculateWithdrawalParams['elements'],
): CalculateWithdrawalParams {
  const { formValue } = withdrawal
  const [startOfIndependence] = config.startEnd
  const endOfLife = config.endOfLife || config.startEnd[1]
  const lifeExpectancyTable = getEffectiveLifeExpectancyTable(
    config.lifeExpectancyTable ?? 'german_2020_22',
    config.planningMode ?? 'individual',
    config.gender,
  )

  return {
    elements,
    startYear: startOfIndependence + 1,
    endYear: endOfLife,
    strategy: formValue.strategie,
    withdrawalFrequency: formValue.withdrawalFrequency,
    returnConfig: buildWithdrawalReturnConfig({
      withdrawalReturnMode: withdrawal.withdrawalReturnMode,
      withdrawalVariableReturns: withdrawal.withdrawalVariableReturns,
      withdrawalAverageReturn: withdrawal.withdrawalAverageReturn,
      withdrawalStandardDeviation: withdrawal.withdrawalStandardDeviation,
      withdrawalRandomSeed: withdrawal.withdrawalRandomSeed,
      withdrawalMultiAssetConfig: config.withdrawalMultiAssetConfig,
      formValueRendite: formValue.rendite,
    }),
    taxRate: config.steuerlast / 100,
    teilfreistellungsquote: config.teilfreistellungsquote / 100,
    freibetragPerYear: undefined,
    ...buildAllStrategyConfigs(formValue, lifeExpectancyTable, config.customLifeExpectancy),
    ...buildWithdrawalTaxParams(config, withdrawal),
    inflationConfig: formValue.inflationAktiv ? { inflationRate: formValue.inflationsrate / 100 } : undefined,
    steuerReduzierenEndkapital: config.steuerReduzierenEndkapitalEntspharphase,
    statutoryPensionConfig: getEffectiveStatutoryPensionConfig(config) || undefined,
    otherIncomeConfig: withdrawal.otherIncomeConfig,
    healthCareInsuranceConfig: buildHealthCareInsuranceConfig(formValue),
    birthYear: config.birthYear || 1990,
  }
}

/**
 * Withdrawal configuration for a plan that has none: the 4 % rule with the savings return.
 * Inflation is off, so that the result equals the former default of the overview summary.
 */
export function createFallbackWithdrawalConfiguration(rendite: number): WithdrawalConfiguration {
  return {
    formValue: {
      strategie: '4prozent',
      rendite,
      withdrawalFrequency: 'yearly',
      inflationAktiv: false,
      inflationsrate: 2,
      monatlicheBetrag: 2000,
      guardrailsAktiv: false,
      guardrailsSchwelle: 10,
      variabelProzent: 5,
      dynamischBasisrate: 4,
      dynamischObereSchwell: 8,
      dynamischObereAnpassung: 5,
      dynamischUntereSchwell: 2,
      dynamischUntereAnpassung: -5,
      rmdStartAge: 65,
      kapitalerhaltNominalReturn: 7,
      kapitalerhaltInflationRate: 2,
      steueroptimierteEntnahmeBaseWithdrawalRate: 0.04,
      steueroptimierteEntnahmeTargetTaxRate: DEFAULT_TAX_RATES.KAPITALERTRAGSTEUER,
      steueroptimierteEntnahmeOptimizationMode: 'balanced',
      steueroptimierteEntnahmeFreibetragUtilizationTarget: 0.85,
      steueroptimierteEntnahmeRebalanceFrequency: 'yearly',
      einkommensteuersatz: 18,
    },
    withdrawalReturnMode: 'fixed',
    withdrawalVariableReturns: {},
    withdrawalAverageReturn: rendite,
    withdrawalStandardDeviation: 0,
    useSegmentedWithdrawal: false,
    withdrawalSegments: [],
    useComparisonMode: false,
    comparisonStrategies: [],
    useSegmentedComparisonMode: false,
    segmentedComparisonStrategies: [],
  }
}

// ---------------------------------------------------------------------------
// Comparison strategies
// ---------------------------------------------------------------------------

export interface CalculateComparisonStrategyParams {
  strategy: ComparisonStrategy
  elements: CalculateWithdrawalParams['elements']
  startOfIndependence: number
  endOfLife: number
  steuerlast: number
  teilfreistellungsquote: number
  planningMode: 'individual' | 'couple'
  grundfreibetragAktiv: boolean
  grundfreibetragBetrag: number
  grundfreibetragManuell: boolean
  steuerReduzierenEndkapitalEntspharphase: boolean
  effectiveStatutoryPensionConfig: StatutoryPensionConfig | null
  otherIncomeConfig: OtherIncomeConfiguration | undefined
  healthCareInsuranceConfig: HealthCareInsuranceConfig | undefined
  birthYear: number | undefined
  customLifeExpectancy: number | undefined
  guenstigerPruefungAktiv: boolean
  getEffectiveLifeExpectancyTable: () => LifeExpectancyTable
}

function buildMonthlyConfig(strategy: ComparisonStrategy) {
  return strategy.strategie === 'monatlich_fest' ? { monthlyAmount: strategy.monatlicheBetrag || 2000 } : undefined
}

function buildCustomPercentage(strategy: ComparisonStrategy) {
  return strategy.strategie === 'variabel_prozent' ? (strategy.variabelProzent || 5) / 100 : undefined
}

function buildDynamicConfig(strategy: ComparisonStrategy) {
  return strategy.strategie === 'dynamisch'
    ? {
        baseWithdrawalRate: (strategy.dynamischBasisrate || 4) / 100,
        upperThresholdReturn: (strategy.dynamischObereSchwell || 8) / 100,
        upperThresholdAdjustment: (strategy.dynamischObereAnpassung || 5) / 100,
        lowerThresholdReturn: (strategy.dynamischUntereSchwell || 2) / 100,
        lowerThresholdAdjustment: (strategy.dynamischUntereAnpassung || -5) / 100,
      }
    : undefined
}

function buildBucketConfig(strategy: ComparisonStrategy) {
  return strategy.strategie === 'bucket_strategie'
    ? {
        initialCashCushion: strategy.bucketInitialCash || 20000,
        refillThreshold: strategy.bucketRefillThreshold || 5000,
        refillPercentage: strategy.bucketRefillPercentage || 0.5,
        baseWithdrawalRate: (strategy.bucketBaseRate || 4) / 100,
      }
    : undefined
}

function buildRMDConfig(
  strategy: ComparisonStrategy,
  getTable: () => LifeExpectancyTable,
  customLifeExpectancy: number | undefined,
) {
  return strategy.strategie === 'rmd'
    ? {
        startAge: strategy.rmdStartAge || 65,
        lifeExpectancyTable: getTable(),
        ...(customLifeExpectancy !== undefined && { customLifeExpectancy }),
      }
    : undefined
}

function buildKapitalerhaltConfig(strategy: ComparisonStrategy) {
  return strategy.strategie === 'kapitalerhalt'
    ? {
        nominalReturn: (strategy.kapitalerhaltNominalReturn || 7) / 100,
        inflationRate: (strategy.kapitalerhaltInflationRate || 2) / 100,
      }
    : undefined
}

function buildSteueroptimierteEntnahmeConfig(strategy: ComparisonStrategy) {
  return strategy.strategie === 'steueroptimiert'
    ? {
        baseWithdrawalRate: 0.04,
        targetTaxRate: DEFAULT_TAX_RATES.KAPITALERTRAGSTEUER,
        optimizationMode: 'balanced' as const,
        freibetragUtilizationTarget: 0.85,
        rebalanceFrequency: 'yearly' as const,
      }
    : undefined
}

function buildComparisonStrategyConfigs(
  strategy: ComparisonStrategy,
  getTable: () => LifeExpectancyTable,
  customLifeExpectancy?: number,
) {
  return {
    monthlyConfig: buildMonthlyConfig(strategy),
    customPercentage: buildCustomPercentage(strategy),
    dynamicConfig: buildDynamicConfig(strategy),
    bucketConfig: buildBucketConfig(strategy),
    rmdConfig: buildRMDConfig(strategy, getTable, customLifeExpectancy),
    kapitalerhaltConfig: buildKapitalerhaltConfig(strategy),
    steueroptimierteEntnahmeConfig: buildSteueroptimierteEntnahmeConfig(strategy),
  }
}

function buildEffectiveHealthCareInsuranceConfig(healthCareInsuranceConfig: HealthCareInsuranceConfig | undefined) {
  return healthCareInsuranceConfig
    ? {
        ...healthCareInsuranceConfig,
        insuranceType: healthCareInsuranceConfig.insuranceType || ('statutory' as const),
      }
    : undefined
}

/**
 * Build the parameters of `calculateWithdrawal` for one comparison strategy
 */
export function buildComparisonWithdrawalParams(
  params: CalculateComparisonStrategyParams,
  returnConfig: ReturnConfiguration,
): CalculateWithdrawalParams {
  const { strategy, startOfIndependence, endOfLife, planningMode, grundfreibetragAktiv } = params

  return {
    elements: params.elements,
    startYear: startOfIndependence + 1,
    endYear: endOfLife,
    strategy: strategy.strategie,
    returnConfig,
    taxRate: params.steuerlast,
    teilfreistellungsquote: params.teilfreistellungsquote,
    freibetragPerYear: createPlanningModeAwareFreibetragPerYear(startOfIndependence + 1, endOfLife, planningMode),
    ...buildComparisonStrategyConfigs(strategy, params.getEffectiveLifeExpectancyTable, params.customLifeExpectancy),
    enableGrundfreibetrag: grundfreibetragAktiv,
    grundfreibetragPerYear: grundfreibetragAktiv
      ? buildGrundfreibetragPerYear(startOfIndependence, endOfLife, {
          manuell: params.grundfreibetragManuell,
          betrag: params.grundfreibetragBetrag,
          planningMode,
        })
      : undefined,
    steuerReduzierenEndkapital: params.steuerReduzierenEndkapitalEntspharphase,
    statutoryPensionConfig: params.effectiveStatutoryPensionConfig || undefined,
    otherIncomeConfig: params.otherIncomeConfig,
    healthCareInsuranceConfig: buildEffectiveHealthCareInsuranceConfig(params.healthCareInsuranceConfig),
    birthYear: params.birthYear,
    guenstigerPruefungAktiv: params.guenstigerPruefungAktiv,
  }
}
