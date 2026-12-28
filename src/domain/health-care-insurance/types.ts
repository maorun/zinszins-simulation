/**
 * Types for German health and care insurance (Kranken- und Pflegeversicherung) integration
 *
 * German health and care insurance contributions vary significantly between:
 * - Pre-retirement (Vorrente): Higher contribution rates, typically based on income
 * - During retirement (Rente): Different contribution rates for retirees
 *
 * These contributions should be deducted from withdrawal amounts.
 */

/**
 * Planning mode for health insurance configuration
 */
export type HealthCarePlanningMode = 'individual' | 'couple'

/**
 * Couple strategy for statutory health insurance
 */
export type CoupleHealthInsuranceStrategy = 'individual' | 'family' | 'optimize'

/**
 * Family insurance thresholds for German statutory health insurance
 */
export interface FamilyInsuranceThresholds {
  /** Regular employment limit (monthly, EUR) */
  regularEmploymentLimit: number
  /** Mini-job limit (monthly, EUR) */
  miniJobLimit: number
  /** Year these thresholds apply to */
  year: number
}

/**
 * Couple health insurance configuration for statutory insurance
 */
export interface CoupleHealthInsuranceConfig {
  /** Strategy for couple: individual insurance for both, family insurance, or optimize */
  strategy: CoupleHealthInsuranceStrategy

  /** Family insurance thresholds */
  familyInsuranceThresholds: FamilyInsuranceThresholds

  /** Person 1 configuration */
  person1: {
    /** Person name for display */
    name?: string
    /** Birth year for age calculations */
    birthYear?: number
    /** Share of withdrawal amount allocated to this person (0-1) */
    withdrawalShare: number
    /** Other income sources for this person */
    otherIncomeAnnual: number
    /** Additional care insurance for childless */
    additionalCareInsuranceForChildless: boolean
    /** Number of children under 25 years old (for Kinderabschlag in care insurance) */
    numberOfChildrenUnder25?: number
    /** Optional birth years of children (used to determine children under 25 per simulation year) */
    childrenBirthYears?: number[]
  }

  /** Person 2 configuration */
  person2: {
    /** Person name for display */
    name?: string
    /** Birth year for age calculations */
    birthYear?: number
    /** Share of withdrawal amount allocated to this person (0-1) */
    withdrawalShare: number
    /** Other income sources for this person */
    otherIncomeAnnual: number
    /** Additional care insurance for childless */
    additionalCareInsuranceForChildless: boolean
    /** Number of children under 25 years old (for Kinderabschlag in care insurance) */
    numberOfChildrenUnder25?: number
    /** Optional birth years of children (used to determine children under 25 per simulation year) */
    childrenBirthYears?: number[]
  }
}

/**
 * Membership status for German statutory health insurance (GKV)
 * - 'kvdr': Krankenversicherung der Rentner / pflichtversichert (no contributions on capital income)
 * - 'freiwillig': Freiwillig versichert / voluntary member (contributions on capital income up to Beitragsbemessungsgrenze)
 */
export type StatutoryHealthInsuranceStatus = 'kvdr' | 'freiwillig'

/**
 * Configuration for German health and care insurance contributions
 */
export interface HealthCareInsuranceConfig {
  /** Whether health and care insurance contributions are enabled in the calculation */
  enabled: boolean

  /** Planning mode: individual or couple */
  planningMode: HealthCarePlanningMode

  /** Insurance type: 'statutory' for gesetzliche KV or 'private' for private KV */
  insuranceType: 'statutory' | 'private'

  /** For statutory insurance: Membership status ('kvdr' or 'freiwillig', default: 'kvdr') */
  statutoryStatus?: StatutoryHealthInsuranceStatus

  /** For statutory insurance: Whether to include employer contributions in withdrawal phase (default: true) */
  includeEmployerContribution: boolean

  /** For statutory insurance: Health insurance contribution rate (fixed at 14.6% including employer portion) */
  statutoryHealthInsuranceRate: number

  /** For statutory insurance: Care insurance contribution rate (fixed at 3.05% including employer portion) */
  statutoryCareInsuranceRate: number

  /** For statutory insurance: Minimum contribution base amount (annual) */
  statutoryMinimumIncomeBase: number

  /** For statutory insurance: Maximum contribution base amount (annual) - Beitragsbemessungsgrenze */
  statutoryMaximumIncomeBase: number

  /** For private insurance: Monthly health insurance premium */
  privateHealthInsuranceMonthly: number

  /** For private insurance: Monthly care insurance premium */
  privateCareInsuranceMonthly: number

  /** For private insurance: Annual inflation rate for premium adjustment (default: 2%) */
  privateInsuranceInflationRate: number

  /** Year when retirement begins */
  retirementStartYear: number

  /** Additional care insurance contribution for childless individuals over 23 (default: 0.6%) */
  additionalCareInsuranceForChildless: boolean

  /** Age at which additional care insurance applies */
  additionalCareInsuranceAge: number

  /** Number of children under 25 years old (for Kinderabschlag in care insurance, § 55 Abs. 3 SGB XI) */
  numberOfChildrenUnder25?: number

  /** Optional birth years of children (used to determine children under 25 per simulation year) */
  childrenBirthYears?: number[]

  /** Couple configuration (only used when planningMode is 'couple') */
  coupleConfig?: CoupleHealthInsuranceConfig

  /** Legacy property names for backward compatibility */
  /** @deprecated Use statutoryHealthInsuranceRate instead */
  healthInsuranceRatePreRetirement?: number
  /** @deprecated Use statutoryHealthInsuranceRate instead */
  healthInsuranceRateRetirement?: number
  /** @deprecated Use statutoryCareInsuranceRate instead */
  careInsuranceRatePreRetirement?: number
  /** @deprecated Use statutoryCareInsuranceRate instead */
  careInsuranceRateRetirement?: number

  /** Whether to use fixed monthly amounts instead of percentage calculation */
  useFixedAmounts?: boolean
  /** Fixed monthly health insurance amount */
  fixedHealthInsuranceMonthly?: number
  /** Fixed monthly care insurance amount */
  fixedCareInsuranceMonthly?: number

  /** Income thresholds for health and care insurance */
  healthInsuranceIncomeThreshold?: number
  careInsuranceIncomeThreshold?: number
}

/**
 * Result of health and care insurance calculation for a specific year
 */
export interface HealthCareInsuranceYearResult {
  /** Total annual health insurance contribution */
  healthInsuranceAnnual: number

  /** Total annual care insurance contribution */
  careInsuranceAnnual: number

  /** Total annual health and care insurance contribution */
  totalAnnual: number

  /** Monthly health insurance contribution */
  healthInsuranceMonthly: number

  /** Monthly care insurance contribution */
  careInsuranceMonthly: number

  /** Monthly total health and care insurance contribution */
  totalMonthly: number

  /** Insurance type used for calculation */
  insuranceType: 'statutory' | 'private'

  /** Whether this is during retirement phase */
  isRetirementPhase: boolean

  /** For statutory insurance: effective health insurance rate applied (as percentage) */
  effectiveHealthInsuranceRate?: number

  /** For statutory insurance: effective care insurance rate applied (as percentage) */
  effectiveCareInsuranceRate?: number

  /** For statutory insurance: base income amount used for percentage calculation */
  baseIncomeForCalculation?: number

  /** For statutory insurance: whether employer contributions are included */
  includesEmployerContribution?: boolean

  /** Whether additional care insurance for childless was applied */
  appliedAdditionalCareInsurance: boolean

  /** Applied care insurance reduction for children under 25 (Kinderabschlag, in percentage points) */
  careInsuranceChildReduction?: number

  /** For private insurance: inflation adjustment factor applied */
  inflationAdjustmentFactor?: number

  /** Whether fixed amounts were used instead of percentage calculation */
  usedFixedAmounts?: boolean

  /** For statutory insurance: membership status used for calculation */
  statutoryStatus?: StatutoryHealthInsuranceStatus

  /** For statutory insurance: capital income included in the contribution base */
  capitalIncomeIncluded?: number
}

/**
 * Individual person result for couple health insurance calculation
 */
export interface CoupleHealthInsurancePersonResult {
  /** Person identifier */
  personId: 1 | 2
  /** Person name */
  name: string
  /** Individual health insurance result for this person */
  healthInsuranceResult: HealthCareInsuranceYearResult
  /** Income allocated to this person */
  allocatedIncome: number
  /** Other income for this person */
  otherIncome: number
  /** Total income for this person */
  totalIncome: number
  /** Whether this person is covered by family insurance */
  coveredByFamilyInsurance: boolean
  /** Whether this person qualifies for family insurance based on income */
  qualifiesForFamilyInsurance: boolean
}

/**
 * Result of couple health insurance optimization for one year
 */
export interface CoupleHealthInsuranceYearResult {
  /** Strategy used: individual, family, or optimized choice */
  strategyUsed: CoupleHealthInsuranceStrategy
  /** Total annual cost for both persons */
  totalAnnual: number
  /** Total monthly cost for both persons */
  totalMonthly: number
  /** Individual results for each person */
  person1: CoupleHealthInsurancePersonResult
  person2: CoupleHealthInsurancePersonResult
  /** Comparison of different strategies */
  strategyComparison: {
    individual: { totalAnnual: number; totalMonthly: number }
    family: { totalAnnual: number; totalMonthly: number; primaryInsuredPerson: 1 | 2 }
    optimized: {
      totalAnnual: number
      totalMonthly: number
      recommendedStrategy: CoupleHealthInsuranceStrategy
      savings: number
    }
  }
  /** Family insurance details */
  familyInsuranceDetails: {
    threshold: number
    person1QualifiesForFamily: boolean
    person2QualifiesForFamily: boolean
    possibleFamilyInsuranceArrangements: Array<{
      primaryPerson: 1 | 2
      familyInsuredPerson: 1 | 2
      totalCost: number
      viable: boolean
    }>
  }
}

/**
 * Complete health and care insurance calculation result across years
 */
export interface HealthCareInsuranceResult {
  [year: number]: HealthCareInsuranceYearResult
}

/**
 * Complete couple health and care insurance calculation result across years
 */
export interface CoupleHealthCareInsuranceResult {
  [year: number]: CoupleHealthInsuranceYearResult
}
