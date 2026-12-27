import type { SparplanElement } from '@domain/types/sparplan'
import type { ReturnConfiguration } from '@domain/types/returns'
import type { WithdrawalFrequency } from '@domain/types/withdrawal'
import type { BasiszinsConfiguration } from '@domain/types/basiszins'
import type { StatutoryPensionConfig, StatutoryPensionResult } from '../statutory-pension'
import type { OtherIncomeConfiguration, OtherIncomeResult } from '../other-income'
import type {
  HealthCareInsuranceConfig,
  CoupleHealthInsuranceYearResult,
  HealthCareInsuranceYearResult,
} from '../health-care-insurance'
import type { ProgressionsvorbehaltConfig } from '../progressionsvorbehalt'

export type WithdrawalStrategy =
  | '4prozent'
  | '3prozent'
  | 'monatlich_fest'
  | 'variabel_prozent'
  | 'dynamisch'
  | 'bucket_strategie'
  | 'rmd'
  | 'kapitalerhalt'
  | 'steueroptimiert'
  | 'kapitalverzehr'

export type InflationConfig = {
  inflationRate?: number // Annual inflation rate for adjustment (default: 2%)
}

export type WithdrawalResultElement = {
  startkapital: number
  entnahme: number
  endkapital: number
  bezahlteSteuer: number
  genutzterFreibetrag: number
  zinsen: number
  // Optional fields for detailed view
  monatlicheEntnahme?: number
  inflationAnpassung?: number
  portfolioAnpassung?: number
  einkommensteuer?: number
  genutzterGrundfreibetrag?: number
  taxableIncome?: number // Actual taxable income after applying Grundfreibetrag
  altersentlastungsbetrag?: number // Altersentlastungsbetrag (§ 24a EStG) deduction applied
  // Günstigerprüfung information for realized gains
  guenstigerPruefungResultRealizedGains?: {
    abgeltungssteuerAmount: number
    personalTaxAmount: number
    usedTaxRate: number
    isFavorable: 'abgeltungssteuer' | 'personal' | 'equal'
    explanation: string
  }
  // Dynamic strategy specific fields
  dynamischeAnpassung?: number // Amount of dynamic adjustment applied
  vorjahresRendite?: number // Previous year's return rate (for dynamic strategy)
  // Tax optimization specific fields
  steueroptimierungAnpassung?: number // Amount of tax optimization adjustment applied
  // Bucket strategy specific fields
  cashCushionStart?: number // Cash cushion amount at start of year
  cashCushionEnd?: number // Cash cushion amount at end of year
  bucketUsed?: 'portfolio' | 'cash' // Which bucket was used for withdrawal
  refillAmount?: number // Amount moved from portfolio to cash cushion
  // Vorabpauschale fields for transparency
  vorabpauschale?: number // Total Vorabpauschale amount for the year
  vorabpauschaleDetails?: {
    basiszins: number
    basisertrag: number
    vorabpauschaleAmount: number
    steuerVorFreibetrag: number
    jahresgewinn: number
    anteilImJahr: number
    startkapital: number // For explanation calculations
  }
  // Statutory pension fields
  statutoryPension?: {
    grossAnnualAmount: number
    netAnnualAmount: number
    incomeTax: number
    taxableAmount: number
  }
  // Other income sources fields
  otherIncome?: {
    totalNetAmount: number
    totalTaxAmount: number
    sourceCount: number
  }
  // Health and care insurance fields
  healthCareInsurance?: {
    healthInsuranceAnnual: number
    careInsuranceAnnual: number
    totalAnnual: number
    healthInsuranceMonthly: number
    careInsuranceMonthly: number
    totalMonthly: number
    usedFixedAmounts: boolean
    isRetirementPhase: boolean
    effectiveHealthInsuranceRate: number
    effectiveCareInsuranceRate: number
    capitalIncomeIncluded?: number
    // Couple health insurance details (only present when in couple mode)
    coupleDetails?: CoupleHealthInsuranceYearResult
  }
}

export type WithdrawalResult = {
  [year: number]: WithdrawalResultElement
}

export type MonthlyWithdrawalConfig = {
  monthlyAmount: number // Fixed monthly withdrawal amount in €
  inflationRate?: number // Annual inflation rate for adjustment (default: 2%)
  enableGuardrails?: boolean // Enable dynamic adjustment based on portfolio performance
  guardrailsThreshold?: number // Threshold for portfolio performance adjustment (default: 10%)
}

export type DynamicWithdrawalConfig = {
  baseWithdrawalRate: number // Base withdrawal rate as percentage (e.g., 0.04 for 4%)
  upperThresholdReturn: number // Upper threshold return rate as percentage (e.g., 0.08 for 8%)
  // Relative adjustment when return exceeds upper threshold (e.g., 0.05 for 5% increase)
  upperThresholdAdjustment: number
  lowerThresholdReturn: number // Lower threshold return rate as percentage (e.g., 0.02 for 2%)
  // Relative adjustment when return falls below lower threshold (e.g., -0.05 for 5% decrease)
  lowerThresholdAdjustment: number
}

export type BucketSubStrategy = '4prozent' | '3prozent' | 'variabel_prozent' | 'monatlich_fest' | 'dynamisch'

export type BucketStrategyConfig = {
  initialCashCushion: number // Initial cash cushion amount in €
  refillThreshold: number // Threshold for moving gains to cash cushion in €
  refillPercentage: number // Percentage of gains above threshold to move to cash (e.g., 0.5 for 50%)
  // Base withdrawal rate as percentage (e.g., 0.04 for 4%)
  // - only used when subStrategy is not "variabel_prozent" or "monatlich_fest"
  baseWithdrawalRate: number
  // Sub-strategy configuration
  // Which withdrawal strategy to use within bucket strategy (optional for backward compatibility)
  subStrategy?: BucketSubStrategy
  variabelProzent?: number // Variable percentage for variabel_prozent sub-strategy
  monatlicheBetrag?: number // Monthly amount for monatlich_fest sub-strategy
  // Dynamic strategy sub-configuration
  dynamischBasisrate?: number
  dynamischObereSchwell?: number
  dynamischObereAnpassung?: number
  dynamischUntereSchwell?: number
  dynamischUntereAnpassung?: number
}

export type RMDConfig = {
  startAge: number // Age at start of withdrawal phase (required)
  lifeExpectancyTable: 'german_2020_22' | 'german_male_2020_22' | 'german_female_2020_22' | 'custom' // Which mortality table to use
  customLifeExpectancy?: number // Custom life expectancy override (years)
}

export type KapitalerhaltConfig = {
  nominalReturn: number // Expected nominal return rate as percentage (e.g., 0.07 for 7%)
  inflationRate: number // Expected inflation rate as percentage (e.g., 0.02 for 2%)
}

export type KapitalverzehrConfig = {
  targetAge: number // Target age by which capital should be fully depleted
  safetyBuffer: number // Safety buffer in years (e.g., 5 years for longevity risk)
  minWithdrawalRate?: number // Optional minimum withdrawal rate to ensure meaningful withdrawals
  maxWithdrawalRate?: number // Optional maximum withdrawal rate to prevent excessive early withdrawals
}

export type SteueroptimierteEntnahmeConfig = {
  baseWithdrawalRate: number // Base withdrawal rate as percentage (e.g., 0.04 for 4%)
  targetTaxRate: number // Target tax rate to optimize towards (default: current tax rate)
  optimizationMode: 'minimize_taxes' | 'maximize_after_tax' | 'balanced' // Optimization strategy
  freibetragUtilizationTarget: number // Target Freibetrag utilization (0.8 = use 80% of available Freibetrag)
  rebalanceFrequency: 'yearly' | 'quarterly' | 'as_needed' // How often to rebalance the strategy
}

export type MutableLayer = SparplanElement & {
  currentValue: number
  costBasis: number
  accumulatedVorabpauschale: number
}

export type CalculateWithdrawalParams = {
  elements: SparplanElement[]
  startYear: number
  endYear: number
  strategy: WithdrawalStrategy
  withdrawalFrequency?: WithdrawalFrequency
  returnConfig: ReturnConfiguration
  taxRate?: number
  teilfreistellungsquote?: number
  freibetragPerYear?: { [year: number]: number }
  steuerReduzierenEndkapital?: boolean
  monthlyConfig?: MonthlyWithdrawalConfig
  customPercentage?: number
  enableGrundfreibetrag?: boolean
  grundfreibetragPerYear?: { [year: number]: number }
  // Income tax rate - only used when Grundfreibetrag is active WITHOUT Günstigerprüfung
  incomeTaxRate?: number
  // Günstigerprüfung settings - when active, uses progressive tax automatically (incomeTaxRate is ignored)
  guenstigerPruefungAktiv?: boolean
  // Church tax (Kirchensteuer) settings
  kirchensteuerAktiv?: boolean
  kirchensteuersatz?: number
  inflationConfig?: InflationConfig
  dynamicConfig?: DynamicWithdrawalConfig
  bucketConfig?: BucketStrategyConfig
  rmdConfig?: RMDConfig
  kapitalerhaltConfig?: KapitalerhaltConfig
  kapitalverzehrConfig?: KapitalverzehrConfig
  steueroptimierteEntnahmeConfig?: SteueroptimierteEntnahmeConfig
  basiszinsConfiguration?: BasiszinsConfiguration
  statutoryPensionConfig?: StatutoryPensionConfig
  otherIncomeConfig?: OtherIncomeConfiguration
  healthCareInsuranceConfig?: HealthCareInsuranceConfig
  birthYear?: number // For health care insurance age calculation
  progressionsvorbehaltConfig?: ProgressionsvorbehaltConfig
}

/**
 * Parameters for calculating base withdrawal amount
 */
export type BaseWithdrawalParams = {
  strategy: WithdrawalStrategy
  initialStartingCapital: number
  monthlyConfig?: MonthlyWithdrawalConfig
  customPercentage?: number
  dynamicConfig?: DynamicWithdrawalConfig
  bucketConfig?: BucketStrategyConfig
  rmdConfig?: RMDConfig
  kapitalerhaltConfig?: KapitalerhaltConfig
  kapitalverzehrConfig?: KapitalverzehrConfig
  steueroptimierteEntnahmeConfig?: SteueroptimierteEntnahmeConfig
  currentYear?: number
  birthYear?: number
}

export type AdjustedWithdrawalParams = {
  strategy: WithdrawalStrategy
  baseWithdrawalAmount: number
  capitalAtStartOfYear: number
  year: number
  startYear: number
  yearlyGrowthRates: Record<number, number>
  rmdConfig: RMDConfig | undefined
  kapitalverzehrConfig: KapitalverzehrConfig | undefined
  birthYear: number | undefined
  inflationConfig: InflationConfig | undefined
  dynamicConfig: DynamicWithdrawalConfig | undefined
  bucketConfig: BucketStrategyConfig | undefined
  steueroptimierteEntnahmeConfig: SteueroptimierteEntnahmeConfig | undefined
  getFreibetragForYear: (year: number) => number
  taxRate: number
  teilfreistellungsquote: number
}

export type AdjustedWithdrawalResult = {
  annualWithdrawal: number
  inflationAnpassung: number
  dynamischeAnpassung: number
  vorjahresRendite: number | undefined
  steueroptimierungAnpassung: number
}

/**
 * Income source fields result type
 */
export interface IncomeSourceFields {
  statutoryPension?: {
    grossAnnualAmount: number
    netAnnualAmount: number
    incomeTax: number
    taxableAmount: number
  }
  otherIncome?: {
    totalNetAmount: number
    totalTaxAmount: number
    sourceCount: number
  }
  healthCareInsurance?: {
    healthInsuranceAnnual: number
    careInsuranceAnnual: number
    totalAnnual: number
    healthInsuranceMonthly: number
    careInsuranceMonthly: number
    totalMonthly: number
    usedFixedAmounts: boolean
    isRetirementPhase: boolean
    effectiveHealthInsuranceRate: number
    effectiveCareInsuranceRate: number
    capitalIncomeIncluded?: number
    coupleDetails?: CoupleHealthInsuranceYearResult
  }
}

export type WithdrawalYearParams = {
  startYear: number
  mutableLayers: MutableLayer[]
  yearlyGrowthRates: Record<number, number>
  baseWithdrawalAmount: number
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
 * Parameters for yearly tax calculation
 */
export type YearlyTaxesParams = {
  mutableLayers: MutableLayer[]
  returnRate: number
  year: number
  basiszinsConfiguration: BasiszinsConfiguration | undefined
  taxRate: number
  teilfreistellungsquote: number
  freibetragPerYear: Record<number, number> | undefined
  effectiveWithdrawal: number
  strategy: WithdrawalStrategy
  bucketUsed: 'portfolio' | 'cash' | undefined
  guenstigerPruefungAktiv: boolean
  incomeTaxRate: number | undefined
  kirchensteuerAktiv: boolean
  kirchensteuersatz: number
  steuerReduzierenEndkapital: boolean
  enableGrundfreibetrag: boolean | undefined
  entnahme: number
  getGrundfreibetragForYear: (year: number) => number
  statutoryPensionData: StatutoryPensionResult
  otherIncomeData: OtherIncomeResult
  healthCareInsuranceData: HealthCareInsuranceYearResult | undefined
  healthCareInsuranceConfig: HealthCareInsuranceConfig | undefined
  progressionsvorbehaltConfig?: ProgressionsvorbehaltConfig
  birthYear?: number
}

/**
 * Günstigerprüfung result for realized gains
 */
export type GuenstigerPruefungResultType = {
  abgeltungssteuerAmount: number
  personalTaxAmount: number
  usedTaxRate: number
  isFavorable: 'abgeltungssteuer' | 'personal' | 'equal'
  availableGrundfreibetrag: number
  usedGrundfreibetrag: number
  explanation: string
}

/**
 * Vorabpauschale details for a year
 */
export type VorabpauschaleDetailsType = {
  basiszins: number
  basisertrag: number
  vorabpauschaleAmount: number
  steuerVorFreibetrag: number
  jahresgewinn: number
  anteilImJahr: number
  startkapital: number
}

/**
 * Result of yearly tax calculation
 */
export type YearlyTaxesResult = {
  taxOnRealizedGains: number
  freibetragUsedOnGains: number
  taxOnVorabpauschale: number
  freibetragUsedOnVorab: number
  einkommensteuer: number
  genutzterGrundfreibetrag: number
  taxableIncome: number
  altersentlastungsbetrag: number
  guenstigerPruefungResultRealizedGains: GuenstigerPruefungResultType | null
  totalVorabpauschale: number
  vorabpauschaleDetails: VorabpauschaleDetailsType | undefined
  capitalAtStartOfYear: number
}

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
