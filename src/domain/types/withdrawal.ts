import type {
  WithdrawalStrategy,
  MonthlyWithdrawalConfig,
  InflationConfig,
  DynamicWithdrawalConfig,
  BucketStrategyConfig,
  RMDConfig,
  SteueroptimierteEntnahmeConfig,
} from '../../../helpers/withdrawal'
import type { ReturnConfiguration } from './returns'
import type { StatutoryPensionConfig } from '../../../helpers/statutory-pension'
import type { OtherIncomeConfiguration } from '../../../helpers/other-income'
import type { HealthCareInsuranceConfig } from '../../../helpers/health-care-insurance'
import type { MultiAssetPortfolioConfig } from '../../../helpers/multi-asset-portfolio'
import type { PartTimeRetirementWorkConfig } from '../../../helpers/part-time-retirement-work'

/**
 * Configuration for a single withdrawal segment (time period)
 */
export type WithdrawalSegment = {
  /** Unique identifier for the segment */
  id: string
  /** Display name for the segment */
  name: string
  /** Start year of the segment (inclusive) */
  startYear: number
  /** End year of the segment (inclusive) */
  endYear: number
  /** Withdrawal strategy for this segment */
  strategy: WithdrawalStrategy
  /** Withdrawal frequency for this segment */
  withdrawalFrequency: WithdrawalFrequency
  /** Return configuration for this segment */
  returnConfig: ReturnConfiguration
  /** Custom withdrawal percentage (for variabel_prozent strategy) */
  customPercentage?: number
  /** Monthly withdrawal configuration (for monatlich_fest strategy) */
  monthlyConfig?: MonthlyWithdrawalConfig
  /** Inflation configuration for this segment */
  inflationConfig?: InflationConfig
  /** Dynamic withdrawal configuration (for dynamisch strategy) */
  dynamicConfig?: DynamicWithdrawalConfig
  /** Bucket strategy configuration (for bucket_strategie strategy) */
  bucketConfig?: BucketStrategyConfig
  /** RMD configuration (for rmd strategy) */
  rmdConfig?: RMDConfig
  /** Steueroptimierte Entnahme configuration (for steueroptimiert strategy) */
  steuerOptimierteConfig?: SteueroptimierteEntnahmeConfig
  /** Whether taxes should reduce capital for this segment */
  steuerReduzierenEndkapital?: boolean
}

/**
 * Configuration for segmented withdrawal strategy
 */
export type SegmentedWithdrawalConfig = {
  /** Array of withdrawal segments ordered by time */
  segments: WithdrawalSegment[]
  /** Global tax rate applied to all segments */
  taxRate: number
  /** Global tax allowance configuration */
  freibetragPerYear?: { [year: number]: number }
  /** Statutory pension configuration (applies to all segments) */
  statutoryPensionConfig?: StatutoryPensionConfig
  /** Church tax configuration */
  kirchensteuerAktiv?: boolean
  kirchensteuersatz?: number
}

/**
 * Return mode for withdrawal phase (includes multi-asset support)
 */
export type WithdrawalReturnMode = 'fixed' | 'random' | 'variable' | 'multiasset'

/**
 * Frequency mode for withdrawal calculations
 */
export type WithdrawalFrequency = 'yearly' | 'monthly'

/**
 * Form values for withdrawal configuration
 */
export interface WithdrawalFormValue {
  // endOfLife moved to global configuration
  strategie: WithdrawalStrategy
  rendite: number
  // Withdrawal frequency configuration
  withdrawalFrequency: WithdrawalFrequency
  // General inflation settings
  inflationAktiv: boolean
  inflationsrate: number
  // Monthly strategy specific settings
  monatlicheBetrag: number
  guardrailsAktiv: boolean
  guardrailsSchwelle: number
  // Custom percentage strategy specific settings
  variabelProzent: number
  // Dynamic strategy specific settings
  dynamischBasisrate: number
  dynamischObereSchwell: number
  dynamischObereAnpassung: number
  dynamischUntereSchwell: number
  dynamischUntereAnpassung: number
  // Bucket strategy specific settings
  bucketConfig?: BucketStrategyConfig
  // RMD strategy specific settings
  rmdStartAge: number
  // rmdLifeExpectancyTable and rmdCustomLifeExpectancy moved to global configuration
  // Kapitalerhalt strategy specific settings
  kapitalerhaltNominalReturn: number
  kapitalerhaltInflationRate: number
  // Steueroptimierte Entnahme strategy specific settings
  steueroptimierteEntnahmeBaseWithdrawalRate: number
  steueroptimierteEntnahmeTargetTaxRate: number
  steueroptimierteEntnahmeOptimizationMode: 'minimize_taxes' | 'maximize_after_tax' | 'balanced'
  steueroptimierteEntnahmeFreibetragUtilizationTarget: number
  steueroptimierteEntnahmeRebalanceFrequency: 'yearly' | 'quarterly' | 'as_needed'
  // Statutory pension settings
  statutoryPensionConfig?: StatutoryPensionConfig
  // Health and care insurance settings
  healthCareInsuranceConfig?: HealthCareInsuranceConfig
  // Grundfreibetrag settings (now handled globally, kept for backward compatibility)
  grundfreibetragAktiv?: boolean
  grundfreibetragBetrag?: number
  einkommensteuersatz: number
}

/**
 * Comparison strategy for withdrawal comparison mode
 */
export interface ComparisonStrategy {
  id: string
  name: string
  strategie: WithdrawalStrategy
  rendite: number
  variabelProzent?: number
  monatlicheBetrag?: number
  dynamischBasisrate?: number
  dynamischObereSchwell?: number
  dynamischObereAnpassung?: number
  dynamischUntereSchwell?: number
  dynamischUntereAnpassung?: number
  // Bucket strategy specific fields
  bucketInitialCash?: number
  bucketBaseRate?: number
  bucketRefillThreshold?: number
  bucketRefillPercentage?: number
  // RMD strategy specific fields
  rmdStartAge?: number
  // rmdLifeExpectancyTable and rmdCustomLifeExpectancy moved to global configuration
  // Kapitalerhalt strategy specific fields
  kapitalerhaltNominalReturn?: number
  kapitalerhaltInflationRate?: number
  // Statutory pension configuration
  statutoryPensionConfig?: StatutoryPensionConfig
}

/**
 * Segmented comparison strategy for comparing complete segmented withdrawal configurations
 */
export interface SegmentedComparisonStrategy {
  id: string
  name: string
  segments: WithdrawalSegment[]
}

/**
 * Complete withdrawal configuration that needs to be persisted
 */
export interface WithdrawalConfiguration {
  // Basic withdrawal form values
  formValue: WithdrawalFormValue
  // Return configuration for withdrawal phase
  withdrawalReturnMode: WithdrawalReturnMode
  withdrawalVariableReturns: Record<number, number>
  withdrawalAverageReturn: number
  withdrawalStandardDeviation: number
  withdrawalRandomSeed?: number
  // Multi-asset portfolio configuration for withdrawal phase
  withdrawalMultiAssetConfig?: MultiAssetPortfolioConfig
  // Segmented withdrawal configuration
  useSegmentedWithdrawal: boolean
  withdrawalSegments: WithdrawalSegment[]
  // Comparison mode configuration
  useComparisonMode: boolean
  comparisonStrategies: ComparisonStrategy[]
  // Segmented comparison mode configuration
  useSegmentedComparisonMode: boolean
  segmentedComparisonStrategies: SegmentedComparisonStrategy[]
  // Other income sources configuration
  otherIncomeConfig?: OtherIncomeConfiguration
  // Part-time retirement work configuration
  partTimeRetirementWorkConfig?: PartTimeRetirementWorkConfig
}
