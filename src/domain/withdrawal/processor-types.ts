import type { WithdrawalFrequency } from '@domain/types/withdrawal'
import type { BasiszinsConfiguration } from '@domain/types/basiszins'
import type { StatutoryPensionResult } from '../statutory-pension'
import type { OtherIncomeResult } from '../other-income'
import type {
  HealthCareInsuranceConfig,
  CoupleHealthInsuranceYearResult,
  HealthCareInsuranceYearResult,
} from '../health-care-insurance'
import type { ProgressionsvorbehaltConfig } from '../progressionsvorbehalt'
import type {
  MutableLayer,
  WithdrawalStrategy,
  MonthlyWithdrawalConfig,
  InflationConfig,
  DynamicWithdrawalConfig,
  BucketStrategyConfig,
  RMDConfig,
  KapitalverzehrConfig,
  SteueroptimierteEntnahmeConfig,
  GuenstigerPruefungResultType,
  VorabpauschaleDetailsType,
} from './types'

/**
 * Extract and prepare parameters for withdrawal processing
 */
export type ProcessYearlyWithdrawalParams = {
  year: number
  startYear: number
  mutableLayers: MutableLayer[]
  yearlyGrowthRates: Record<number, number>
  baseWithdrawalAmount: number
  cashCushion: number
  strategy: WithdrawalStrategy
  withdrawalFrequency: WithdrawalFrequency
  monthlyConfig?: MonthlyWithdrawalConfig
  inflationConfig?: InflationConfig
  dynamicConfig?: DynamicWithdrawalConfig
  bucketConfig?: BucketStrategyConfig
  rmdConfig?: RMDConfig
  kapitalverzehrConfig?: KapitalverzehrConfig
  steueroptimierteEntnahmeConfig?: SteueroptimierteEntnahmeConfig
  basiszinsConfiguration?: BasiszinsConfiguration
  healthCareInsuranceConfig?: HealthCareInsuranceConfig
  taxRate: number
  teilfreistellungsquote: number
  steuerReduzierenEndkapital: boolean
  enableGrundfreibetrag?: boolean
  guenstigerPruefungAktiv: boolean
  incomeTaxRate?: number
  kirchensteuerAktiv: boolean
  kirchensteuersatz: number
  freibetragPerYear?: { [year: number]: number }
  statutoryPensionData: StatutoryPensionResult
  otherIncomeData: OtherIncomeResult
  birthYear?: number
  getFreibetragForYear: (year: number) => number
  getGrundfreibetragForYear: (year: number) => number
  progressionsvorbehaltConfig?: ProgressionsvorbehaltConfig
}

/**
 * Parameters for processWithdrawalAmounts function
 */
export type ProcessWithdrawalAmountsParams = {
  strategy: WithdrawalStrategy
  baseWithdrawalAmount: number
  capitalAtStartOfYear: number
  year: number
  startYear: number
  yearlyGrowthRates: Record<number, number>
  rmdConfig: RMDConfig | undefined
  kapitalverzehrConfig: KapitalverzehrConfig | undefined
  inflationConfig: InflationConfig | undefined
  dynamicConfig: DynamicWithdrawalConfig | undefined
  bucketConfig: BucketStrategyConfig | undefined
  steueroptimierteEntnahmeConfig: SteueroptimierteEntnahmeConfig | undefined
  getFreibetragForYear: (year: number) => number
  taxRate: number
  teilfreistellungsquote: number
  withdrawalFrequency: WithdrawalFrequency
  monthlyConfig: MonthlyWithdrawalConfig | undefined
  cashCushion: number
  healthCareInsuranceConfig: HealthCareInsuranceConfig | undefined
  statutoryPensionData: StatutoryPensionResult
  birthYear: number | undefined
}

/**
 * Return type for processWithdrawalAmounts function
 */
export type ProcessWithdrawalAmountsResult = {
  annualWithdrawal: number
  inflationAnpassung: number
  dynamischeAnpassung: number
  vorjahresRendite: number | undefined
  steueroptimierungAnpassung: number
  entnahme: number
  healthCareInsuranceData: HealthCareInsuranceYearResult | undefined
  coupleHealthCareInsuranceData: CoupleHealthInsuranceYearResult | undefined
  returnRate: number
  cashCushionAtStart: number
  bucketUsed: 'portfolio' | 'cash' | undefined
  currentCashCushion: number
  effectiveWithdrawal: number
  monthlyWithdrawalAmount: number | undefined
}

/**
 * Withdrawal data for a year
 */
export type YearWithdrawalData = {
  entnahme: number
  monthlyWithdrawalAmount: number | undefined
  inflationAnpassung: number
  dynamischeAnpassung: number
  vorjahresRendite: number | undefined
  steueroptimierungAnpassung: number
  cashCushionAtStart: number
  bucketUsed: 'portfolio' | 'cash' | undefined
  healthCareInsuranceData: HealthCareInsuranceYearResult | undefined
  coupleHealthCareInsuranceData: CoupleHealthInsuranceYearResult | undefined
}

/**
 * Tax results for a year
 */
export type YearTaxResults = {
  freibetragUsedOnGains: number
  freibetragUsedOnVorab: number
  einkommensteuer: number
  genutzterGrundfreibetrag: number
  taxableIncome: number
  altersentlastungsbetrag: number
  guenstigerPruefungResultRealizedGains: GuenstigerPruefungResultType | null
  totalVorabpauschale: number
  vorabpauschaleDetails: VorabpauschaleDetailsType | undefined
}

/**
 * Refill data for bucket strategy
 */
export type RefillData = {
  refillAmount: number
  finalCashCushion: number
  finalCapitalAtEndOfYear: number
}

/**
 * Parameters for building final year result
 */
export type BuildFinalYearResultParams = {
  year: number
  capitalAtStartOfYear: number
  withdrawalData: YearWithdrawalData
  taxResults: YearTaxResults
  refillData: RefillData
  totalTaxForYear: number
  inflationConfig: InflationConfig | undefined
  enableGrundfreibetrag: boolean | undefined
  strategy: WithdrawalStrategy
  bucketConfig: BucketStrategyConfig | undefined
  statutoryPensionData: StatutoryPensionResult
  otherIncomeData: OtherIncomeResult
  healthCareInsuranceConfig: HealthCareInsuranceConfig | undefined
}

/**
 * Parameters for building yearly result
 */
export type BuildYearlyResultParams = {
  year: number
  capitalAtStartOfYear: number
  entnahme: number
  finalCapitalAtEndOfYear: number
  totalTaxForYear: number
  freibetragUsedOnGains: number
  freibetragUsedOnVorab: number
  monthlyWithdrawalAmount: number | undefined
  inflationConfig: InflationConfig | undefined
  inflationAnpassung: number
  enableGrundfreibetrag: boolean | undefined
  einkommensteuer: number
  genutzterGrundfreibetrag: number
  taxableIncome: number
  altersentlastungsbetrag?: number
  guenstigerPruefungResultRealizedGains: GuenstigerPruefungResultType | undefined | null
  strategy: WithdrawalStrategy
  dynamischeAnpassung: number
  vorjahresRendite: number | undefined
  bucketConfig: BucketStrategyConfig | undefined
  steueroptimierungAnpassung: number
  cashCushionAtStart: number
  cashCushion: number
  bucketUsed: 'portfolio' | 'cash' | undefined
  refillAmount: number
  totalVorabpauschale: number
  vorabpauschaleDetails: VorabpauschaleDetailsType | undefined
  statutoryPensionData: StatutoryPensionResult
  otherIncomeData: OtherIncomeResult
  healthCareInsuranceData: HealthCareInsuranceYearResult | undefined
  healthCareInsuranceConfig: HealthCareInsuranceConfig | undefined
  coupleHealthCareInsuranceData: CoupleHealthInsuranceYearResult | undefined
}

/**
 * Parameters for calculating year income tax
 */
export interface YearIncomeTaxParams {
  enableGrundfreibetrag: boolean | undefined
  entnahme: number
  year: number
  getGrundfreibetragForYear: (year: number) => number
  statutoryPensionData: StatutoryPensionResult
  otherIncomeData: OtherIncomeResult
  healthCareInsuranceData: HealthCareInsuranceYearResult | undefined
  healthCareInsuranceConfig: HealthCareInsuranceConfig | undefined
  incomeTaxRate: number | undefined
  kirchensteuerAktiv: boolean
  kirchensteuersatz: number
  progressionsvorbehaltConfig?: ProgressionsvorbehaltConfig
  birthYear?: number
}

/**
 * Year income tax result
 */
export interface YearIncomeTaxResult {
  einkommensteuer: number
  genutzterGrundfreibetrag: number
  taxableIncome: number
  altersentlastungsbetrag: number
}

/**
 * Health care insurance calculation result
 */
export interface YearHealthCareInsuranceResult {
  healthCareInsuranceData: HealthCareInsuranceYearResult | undefined
  coupleHealthCareInsuranceData: CoupleHealthInsuranceYearResult | undefined
}

/**
 * Parameters for calculating Vorabpauschale for layers
 */
export type VorabpauschaleLayersParams = {
  mutableLayers: MutableLayer[]
  returnRate: number
  year: number
  basiszinsConfiguration: BasiszinsConfiguration | undefined
  taxRate: number
  teilfreistellungsquote: number
  freibetragPerYear: Record<number, number> | undefined
}

/**
 * Vorabpauschale calculation result for layers
 */
export interface VorabpauschaleLayersResult {
  totalPotentialVorabTax: number
  vorabCalculations: Array<{
    layer: MutableLayer
    vorabpauschaleBetrag: number
    potentialTax: number
    valueBeforeWithdrawal: number
  }>
  yearlyFreibetrag: number
  basiszins: number
}

/**
 * Result of realized gains tax calculation
 */
export interface RealizedGainsTaxResult {
  taxOnRealizedGains: number
  freibetragUsedOnGains: number
  remainingFreibetrag: number
  guenstigerPruefungResult: {
    abgeltungssteuerAmount: number
    personalTaxAmount: number
    usedTaxRate: number
    isFavorable: 'abgeltungssteuer' | 'personal' | 'equal'
    availableGrundfreibetrag: number
    usedGrundfreibetrag: number
    explanation: string
  } | null
}
