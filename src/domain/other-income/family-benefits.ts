/**
 * Family benefit calculators: Kindergeld and Elterngeld (BEEG)
 */

import type {
  ElterngeldConfig,
  KindergeldConfig,
  OtherIncomeSource,
  OtherIncomeYearResult,
} from './types'

function calculateKindergeldStatus(
  config: KindergeldConfig,
  year: number,
): { isActive: boolean; childAge: number; endReason?: string } {
  const childAge = year - config.childBirthYear
  let isActive = true
  let endReason: string | undefined

  if (childAge < 0) {
    isActive = false
    endReason = 'Kind noch nicht geboren'
  } else if (childAge >= 18 && !config.inEducation) {
    isActive = false
    endReason = 'Kind ist 18 oder älter (nicht in Ausbildung)'
  } else if (childAge >= 25) {
    isActive = false
    endReason = 'Kind ist 25 oder älter'
  }

  return { isActive, childAge, endReason }
}

export function applyKindergeldLogic(
  source: OtherIncomeSource,
  year: number,
  amounts: { grossMonthlyAmount: number; grossAnnualAmount: number },
): {
  grossMonthlyAmount: number
  grossAnnualAmount: number
  kindergeldDetails?: OtherIncomeYearResult['kindergeldDetails']
} {
  if (source.type !== 'kindergeld' || !source.kindergeldConfig) {
    return amounts
  }

  const status = calculateKindergeldStatus(source.kindergeldConfig, year)
  if (!status.isActive) {
    return {
      grossMonthlyAmount: 0,
      grossAnnualAmount: 0,
      kindergeldDetails: status,
    }
  }

  return {
    ...amounts,
    kindergeldDetails: status,
  }
}

/**
 * Calculate Elterngeld (Parental Allowance) according to German BEEG
 * (Bundeselterngeld- und Elternzeitgesetz)
 *
 * Key rules:
 * - Basiselterngeld: 65-67% of previous net income, max 1,800€/month, min 300€/month
 * - ElterngeldPlus: 50% of Basiselterngeld amount, but can be received for double duration
 * - Partnerschaftsbonus: Additional months if both parents work part-time
 * - Maximum duration: 12/14 months for Basiselterngeld, up to 24/28 months for ElterngeldPlus
 */
function calculateElterngeldAmount(
  previousMonthlyNetIncome: number,
  useElterngeldPlus: boolean,
  workingPartTime: boolean,
  partTimeMonthlyNetIncome: number,
): { baseAmount: number; actualAmount: number; replacementRate: number } {
  // Determine replacement rate based on income level
  // 67% for income up to 1,200€, 65% for income above 1,240€, graduated in between
  let replacementRate = 0.67

  if (previousMonthlyNetIncome >= 1240) {
    replacementRate = 0.65
  } else if (previousMonthlyNetIncome > 1200) {
    // Graduated decrease from 67% to 65%
    const graduatedIncome = previousMonthlyNetIncome - 1200
    replacementRate = 0.67 - (graduatedIncome / 40) * 0.02
  }

  // Calculate base Elterngeld amount
  let baseAmount = previousMonthlyNetIncome * replacementRate

  // Apply minimum and maximum limits for Basiselterngeld
  const MIN_ELTERNGELD = 300
  const MAX_ELTERNGELD = 1800

  baseAmount = Math.max(MIN_ELTERNGELD, Math.min(MAX_ELTERNGELD, baseAmount))

  // Calculate actual amount based on ElterngeldPlus and part-time work
  let actualAmount = baseAmount

  if (useElterngeldPlus) {
    if (workingPartTime) {
      // ElterngeldPlus with part-time work: complex calculation
      // Income loss = previous income - current part-time income
      const incomeLoss = previousMonthlyNetIncome - partTimeMonthlyNetIncome
      // ElterngeldPlus is 50% of what Basiselterngeld would be for the income loss
      const elterngeldPlusBase = incomeLoss * replacementRate
      actualAmount = Math.max(MIN_ELTERNGELD / 2, Math.min(MAX_ELTERNGELD / 2, elterngeldPlusBase))
    } else {
      // ElterngeldPlus without work: 50% of Basiselterngeld
      actualAmount = baseAmount / 2
    }
  }

  return {
    baseAmount,
    actualAmount,
    replacementRate: replacementRate * 100, // Convert to percentage
  }
}

/**
 * Helper: Calculate child's age in months from birth year/month to current year
 */
function calculateChildAgeMonths(childBirthYear: number, childBirthMonth: number, year: number): number {
  const yearsSinceBirth = year - childBirthYear
  const monthsSinceBirth = yearsSinceBirth * 12 + (12 - childBirthMonth + 1)
  return Math.max(0, monthsSinceBirth)
}

/**
 * Helper: Calculate Elterngeld period start and end in months since birth
 */
function calculateElterngeldPeriod(config: ElterngeldConfig): {
  startMonthsSinceBirth: number
  endMonthsSinceBirth: number
} {
  const startMonthsSinceBirth =
    (config.elterngeldStartYear - config.childBirthYear) * 12 +
    (config.elterngeldStartMonth - config.childBirthMonth)

  const totalElterngeldMonths = config.durationMonths + config.partnerschaftsBonusMonths
  const endMonthsSinceBirth = startMonthsSinceBirth + totalElterngeldMonths

  return { startMonthsSinceBirth, endMonthsSinceBirth }
}

/**
 * Helper: Determine Elterngeld active status and months received in a given year
 */
function calculateElterngeldYearStatus(
  config: ElterngeldConfig,
  year: number,
  elterngeldStartMonthsSinceBirth: number,
  elterngeldEndMonthsSinceBirth: number,
): { isActive: boolean; monthsReceivedThisYear: number; endReason?: string } {
  // Calculate year boundaries in months since birth (using same calculation as elterngeld period)
  const yearStartMonthsSinceBirth = (year - config.childBirthYear) * 12 + (1 - config.childBirthMonth)
  const yearEndMonthsSinceBirth = (year + 1 - config.childBirthYear) * 12 + (1 - config.childBirthMonth)

  if (yearEndMonthsSinceBirth <= elterngeldStartMonthsSinceBirth) {
    return {
      isActive: false,
      monthsReceivedThisYear: 0,
      endReason: 'Elterngeld noch nicht gestartet',
    }
  }

  if (yearStartMonthsSinceBirth >= elterngeldEndMonthsSinceBirth) {
    return {
      isActive: false,
      monthsReceivedThisYear: 0,
      endReason: 'Elterngeld-Bezugsdauer abgelaufen',
    }
  }

  // Calculate how many months in this year Elterngeld is received
  const monthsStart = Math.max(yearStartMonthsSinceBirth, elterngeldStartMonthsSinceBirth)
  const monthsEnd = Math.min(yearEndMonthsSinceBirth, elterngeldEndMonthsSinceBirth)
  const monthsReceivedThisYear = monthsEnd - monthsStart

  return {
    isActive: true,
    monthsReceivedThisYear,
  }
}

/**
 * Calculate Elterngeld status and details for a specific year
 */
function calculateElterngeldStatus(
  config: ElterngeldConfig,
  year: number,
): {
  isActive: boolean
  childAgeMonths: number
  baseMonthlyAmount: number
  actualMonthlyAmount: number
  replacementRatePercent: number
  usingElterngeldPlus: boolean
  receivingPartnerschaftsbonus: boolean
  monthsReceivedThisYear: number
  endReason?: string
} {
  // Calculate child's age in months
  const childAgeMonths = calculateChildAgeMonths(config.childBirthYear, config.childBirthMonth, year)
  const monthsSinceBirth = childAgeMonths

  // Calculate when Elterngeld starts and ends
  const { startMonthsSinceBirth: elterngeldStartMonthsSinceBirth, endMonthsSinceBirth: elterngeldEndMonthsSinceBirth } =
    calculateElterngeldPeriod(config)

  // Calculate Elterngeld amount
  const amounts = calculateElterngeldAmount(
    config.previousMonthlyNetIncome,
    config.useElterngeldPlus,
    config.workingPartTime,
    config.partTimeMonthlyNetIncome,
  )

  // Determine if Elterngeld is active this year
  const { isActive, monthsReceivedThisYear, endReason } = calculateElterngeldYearStatus(
    config,
    year,
    elterngeldStartMonthsSinceBirth,
    elterngeldEndMonthsSinceBirth,
  )

  // Determine if receiving Partnerschaftsbonus this year
  const receivingPartnerschaftsbonus =
    isActive &&
    config.partnerParticipation &&
    config.partnerschaftsBonusMonths > 0 &&
    monthsSinceBirth >= elterngeldStartMonthsSinceBirth + config.durationMonths

  return {
    isActive,
    childAgeMonths,
    baseMonthlyAmount: amounts.baseAmount,
    actualMonthlyAmount: amounts.actualAmount,
    replacementRatePercent: amounts.replacementRate,
    usingElterngeldPlus: config.useElterngeldPlus,
    receivingPartnerschaftsbonus,
    monthsReceivedThisYear,
    endReason,
  }
}

export function applyElterngeldLogic(
  source: OtherIncomeSource,
  year: number,
  amounts: { grossMonthlyAmount: number; grossAnnualAmount: number },
): {
  grossMonthlyAmount: number
  grossAnnualAmount: number
  elterngeldDetails?: OtherIncomeYearResult['elterngeldDetails']
} {
  if (source.type !== 'elterngeld' || !source.elterngeldConfig) {
    return amounts
  }

  const status = calculateElterngeldStatus(source.elterngeldConfig, year)
  if (!status.isActive || status.monthsReceivedThisYear === 0) {
    return {
      grossMonthlyAmount: 0,
      grossAnnualAmount: 0,
      elterngeldDetails: status,
    }
  }

  // Calculate annual amount based on months received this year
  const actualGrossAnnualAmount = status.actualMonthlyAmount * status.monthsReceivedThisYear
  const actualGrossMonthlyAmount = actualGrossAnnualAmount / 12 // Spread across the year for calculation purposes

  return {
    grossMonthlyAmount: actualGrossMonthlyAmount,
    grossAnnualAmount: actualGrossAnnualAmount,
    elterngeldDetails: status,
  }
}
