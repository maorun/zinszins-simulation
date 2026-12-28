import type {
  HealthCareInsuranceConfig,
  HealthCareInsuranceYearResult,
  HealthCareInsuranceResult,
} from './types'

const CARE_INSURANCE_CHILD_DISCOUNT_PER_CHILD = 0.25
const CARE_INSURANCE_MAX_DISCOUNT_CHILDREN = 4
const CARE_INSURANCE_CHILD_AGE_LIMIT = 25

/**
 * Count children under 25 years old from an array of ages
 */
export function countChildrenUnder25(childrenAges: number[]): number {
  return childrenAges.filter((age) => age >= 0 && age < CARE_INSURANCE_CHILD_AGE_LIMIT).length
}

/**
 * Calculate care insurance contribution rate reduction (Kinderabschlag, § 55 Abs. 3 SGB XI)
 * Since July 2023 (PUEG): -0.25 percentage points per child from the 2nd to the 5th child under 25 (max -1.00%).
 */
export function calculateCareInsuranceChildReduction(numberOfChildrenUnder25: number): number {
  if (!Number.isFinite(numberOfChildrenUnder25) || numberOfChildrenUnder25 <= 1) {
    return 0
  }
  const eligibleDiscountChildren = Math.min(
    Math.floor(numberOfChildrenUnder25) - 1,
    CARE_INSURANCE_MAX_DISCOUNT_CHILDREN,
  )
  return Math.round(eligibleDiscountChildren * CARE_INSURANCE_CHILD_DISCOUNT_PER_CHILD * 100) / 100
}

function getEffectiveChildrenUnder25(config: HealthCareInsuranceConfig, year?: number): number {
  if (config.childrenBirthYears && config.childrenBirthYears.length > 0 && year !== undefined) {
    const ages = config.childrenBirthYears.map((birthYear) => year - birthYear)
    return countChildrenUnder25(ages)
  }
  return Math.max(0, Math.floor(config.numberOfChildrenUnder25 ?? 0))
}

function hasAnyChildren(config: HealthCareInsuranceConfig): boolean {
  return (
    (config.numberOfChildrenUnder25 ?? 0) > 0 ||
    Boolean(config.childrenBirthYears && config.childrenBirthYears.length > 0)
  )
}

/**
 * Apply additional care insurance for childless individuals or Kinderabschlag for parents
 */
function applyAdditionalCareInsurance(
  config: HealthCareInsuranceConfig,
  currentAge: number,
  careRate: number,
  year?: number,
): { careRate: number; applied: boolean; childReduction: number } {
  const childrenUnder25 = getEffectiveChildrenUnder25(config, year)
  const childReduction = calculateCareInsuranceChildReduction(childrenUnder25)

  if (childReduction > 0) {
    const reducedRate = Math.max(0, Math.round((careRate - childReduction) * 10000) / 10000)
    return { careRate: reducedRate, applied: false, childReduction }
  }

  if (
    !hasAnyChildren(config) &&
    config.additionalCareInsuranceForChildless &&
    currentAge >= config.additionalCareInsuranceAge
  ) {
    return { careRate: Math.round((careRate + 0.6) * 10000) / 10000, applied: true, childReduction: 0 }
  }

  return { careRate, applied: false, childReduction: 0 }
}

/**
 * Calculate disabled insurance result (all values zero)
 */
function calculateDisabledInsuranceResult(
  config: HealthCareInsuranceConfig,
  year: number,
): HealthCareInsuranceYearResult {
  return {
    healthInsuranceAnnual: 0,
    careInsuranceAnnual: 0,
    totalAnnual: 0,
    healthInsuranceMonthly: 0,
    careInsuranceMonthly: 0,
    totalMonthly: 0,
    insuranceType: config.insuranceType,
    isRetirementPhase: year >= config.retirementStartYear,
    appliedAdditionalCareInsurance: false,
    usedFixedAmounts: false,
  }
}

/**
 * Calculate fixed amounts insurance result
 */
function calculateFixedAmountsResult(
  config: HealthCareInsuranceConfig,
  isRetirementPhase: boolean,
): HealthCareInsuranceYearResult {
  const healthInsuranceAnnual = config.fixedHealthInsuranceMonthly! * 12
  const careInsuranceAnnual = config.fixedCareInsuranceMonthly! * 12

  return {
    healthInsuranceAnnual,
    careInsuranceAnnual,
    totalAnnual: healthInsuranceAnnual + careInsuranceAnnual,
    healthInsuranceMonthly: config.fixedHealthInsuranceMonthly!,
    careInsuranceMonthly: config.fixedCareInsuranceMonthly!,
    totalMonthly: config.fixedHealthInsuranceMonthly! + config.fixedCareInsuranceMonthly!,
    insuranceType: config.insuranceType,
    isRetirementPhase,
    appliedAdditionalCareInsurance: false,
    usedFixedAmounts: true,
  }
}

/**
 * Calculate base income for statutory insurance
 */
function calculateStatutoryBaseIncome(
  config: HealthCareInsuranceConfig,
  withdrawalAmount: number,
  pensionAmount: number,
  capitalIncome = 0,
): { baseIncome: number; capitalIncomeIncluded: number } {
  const capitalIncomeIncluded = config.statutoryStatus === 'freiwillig' ? Math.max(0, capitalIncome) : 0
  const totalIncome = withdrawalAmount + pensionAmount + capitalIncomeIncluded
  const maxIncomeBase = config.healthInsuranceIncomeThreshold || config.statutoryMaximumIncomeBase
  const baseIncome = Math.max(config.statutoryMinimumIncomeBase, Math.min(totalIncome, maxIncomeBase))
  return { baseIncome, capitalIncomeIncluded }
}

/**
 * Calculate insurance rates for statutory insurance
 */
function calculateStatutoryRates(
  config: HealthCareInsuranceConfig,
  isRetirementPhase: boolean,
): { healthRate: number; careRate: number } {
  let healthRate = config.statutoryHealthInsuranceRate
  let careRate = config.statutoryCareInsuranceRate

  if (!isRetirementPhase) {
    if (config.healthInsuranceRatePreRetirement !== undefined) {
      healthRate = config.healthInsuranceRatePreRetirement
    }
    if (config.careInsuranceRatePreRetirement !== undefined) {
      careRate = config.careInsuranceRatePreRetirement
    }
  } else {
    if (config.healthInsuranceRateRetirement !== undefined) {
      healthRate = config.healthInsuranceRateRetirement
    }
    if (config.careInsuranceRateRetirement !== undefined) {
      careRate = config.careInsuranceRateRetirement
    }
    if (!config.includeEmployerContribution && !config.healthInsuranceRateRetirement) {
      healthRate = healthRate / 2
    }
  }

  return { healthRate, careRate }
}

/**
 * Calculate statutory insurance result
 */
function calculateStatutoryInsuranceResult(
  config: HealthCareInsuranceConfig,
  withdrawalAmount: number,
  pensionAmount: number,
  currentAge: number,
  isRetirementPhase: boolean,
  capitalIncome = 0,
  year?: number,
): HealthCareInsuranceYearResult {
  const { baseIncome, capitalIncomeIncluded } = calculateStatutoryBaseIncome(
    config,
    withdrawalAmount,
    pensionAmount,
    capitalIncome,
  )
  const { healthRate, careRate: initialCareRate } = calculateStatutoryRates(config, isRetirementPhase)
  const { careRate, applied, childReduction } = applyAdditionalCareInsurance(config, currentAge, initialCareRate, year)

  const healthInsuranceAnnual = baseIncome * (healthRate / 100)
  const careInsuranceAnnual = baseIncome * (careRate / 100)

  return {
    healthInsuranceAnnual,
    careInsuranceAnnual,
    totalAnnual: healthInsuranceAnnual + careInsuranceAnnual,
    healthInsuranceMonthly: healthInsuranceAnnual / 12,
    careInsuranceMonthly: careInsuranceAnnual / 12,
    totalMonthly: (healthInsuranceAnnual + careInsuranceAnnual) / 12,
    insuranceType: 'statutory',
    isRetirementPhase,
    effectiveHealthInsuranceRate: healthRate,
    effectiveCareInsuranceRate: careRate,
    baseIncomeForCalculation: baseIncome,
    includesEmployerContribution: !isRetirementPhase || config.includeEmployerContribution,
    appliedAdditionalCareInsurance: applied,
    careInsuranceChildReduction: childReduction,
    usedFixedAmounts: false,
    statutoryStatus: config.statutoryStatus || 'kvdr',
    capitalIncomeIncluded,
  }
}

/**
 * Calculate inflation adjusted premiums for private insurance
 */
function calculateInflationAdjustedPremiums(
  config: HealthCareInsuranceConfig,
  year: number,
): { adjustedHealthMonthly: number; adjustedCareMonthly: number; inflationFactor: number } {
  const yearsFromStart = Math.max(0, year - config.retirementStartYear)
  const inflationFactor = Math.pow(1 + config.privateInsuranceInflationRate / 100, yearsFromStart)
  const adjustedHealthMonthly = config.privateHealthInsuranceMonthly * inflationFactor
  const adjustedCareMonthly = config.privateCareInsuranceMonthly * inflationFactor
  return { adjustedHealthMonthly, adjustedCareMonthly, inflationFactor }
}

/**
 * Apply additional care insurance for private insurance
 */
function applyPrivateAdditionalCareInsurance(
  config: HealthCareInsuranceConfig,
  currentAge: number,
  adjustedCareMonthly: number,
  withdrawalAmount: number,
  pensionAmount: number,
): { finalCareMonthly: number; applied: boolean } {
  if (config.additionalCareInsuranceForChildless && currentAge >= config.additionalCareInsuranceAge) {
    const additionalCareAnnual = (withdrawalAmount + pensionAmount) * 0.006
    return { finalCareMonthly: adjustedCareMonthly + additionalCareAnnual / 12, applied: true }
  }
  return { finalCareMonthly: adjustedCareMonthly, applied: false }
}

/**
 * Calculate private insurance result
 */
function calculatePrivateInsuranceResult(
  config: HealthCareInsuranceConfig,
  year: number,
  withdrawalAmount: number,
  pensionAmount: number,
  currentAge: number,
  isRetirementPhase: boolean,
): HealthCareInsuranceYearResult {
  const { adjustedHealthMonthly, adjustedCareMonthly, inflationFactor } = calculateInflationAdjustedPremiums(
    config,
    year,
  )
  const { finalCareMonthly, applied } = applyPrivateAdditionalCareInsurance(
    config,
    currentAge,
    adjustedCareMonthly,
    withdrawalAmount,
    pensionAmount,
  )

  const healthInsuranceAnnual = adjustedHealthMonthly * 12
  const careInsuranceAnnual = finalCareMonthly * 12

  return {
    healthInsuranceAnnual,
    careInsuranceAnnual,
    totalAnnual: healthInsuranceAnnual + careInsuranceAnnual,
    healthInsuranceMonthly: adjustedHealthMonthly,
    careInsuranceMonthly: finalCareMonthly,
    totalMonthly: adjustedHealthMonthly + finalCareMonthly,
    insuranceType: 'private',
    isRetirementPhase,
    appliedAdditionalCareInsurance: applied,
    inflationAdjustmentFactor: inflationFactor,
    usedFixedAmounts: false,
  }
}

function shouldUseFixedAmounts(config: HealthCareInsuranceConfig): boolean {
  return Boolean(config.useFixedAmounts && config.fixedHealthInsuranceMonthly && config.fixedCareInsuranceMonthly)
}

/**
 * Calculate health and care insurance contributions for a given year
 */
export function calculateHealthCareInsuranceForYear(
  config: HealthCareInsuranceConfig,
  year: number,
  withdrawalAmount: number,
  pensionAmount = 0,
  currentAge = 30,
  capitalIncome = 0,
): HealthCareInsuranceYearResult {
  if (!config.enabled) {
    return calculateDisabledInsuranceResult(config, year)
  }

  const isRetirementPhase = year >= config.retirementStartYear

  if (shouldUseFixedAmounts(config)) {
    return calculateFixedAmountsResult(config, isRetirementPhase)
  }

  if (config.insuranceType === 'statutory') {
    return calculateStatutoryInsuranceResult(
      config,
      withdrawalAmount,
      pensionAmount,
      currentAge,
      isRetirementPhase,
      capitalIncome,
      year,
    )
  }

  return calculatePrivateInsuranceResult(config, year, withdrawalAmount, pensionAmount, currentAge, isRetirementPhase)
}

/**
 * Calculate health and care insurance contributions across multiple years
 */
export function calculateHealthCareInsurance(
  config: HealthCareInsuranceConfig,
  startYear: number,
  endYear: number,
  withdrawalAmounts: { [year: number]: number },
  pensionAmounts: { [year: number]: number } = {},
  birthYear?: number,
  capitalIncomes: { [year: number]: number } = {},
): HealthCareInsuranceResult {
  const result: HealthCareInsuranceResult = {}

  for (let year = startYear; year <= endYear; year++) {
    const withdrawalAmount = withdrawalAmounts[year] || 0
    const pensionAmount = pensionAmounts[year] || 0
    const currentAge = birthYear ? year - birthYear : 30
    const capitalIncome = capitalIncomes[year] || 0

    result[year] = calculateHealthCareInsuranceForYear(
      config,
      year,
      withdrawalAmount,
      pensionAmount,
      currentAge,
      capitalIncome,
    )
  }

  return result
}
