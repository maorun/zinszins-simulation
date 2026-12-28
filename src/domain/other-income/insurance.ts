/**
 * Insurance-related income and cost calculators:
 * - BU-Rente (Disability Insurance)
 * - Kapitallebensversicherung (Capital Life Insurance)
 * - Pflegezusatzversicherung (Long-term Care Insurance)
 * - Risikolebensversicherung (Term Life Insurance)
 */

import type {
  BURenteConfig,
  KapitallebensversicherungConfig,
  OtherIncomeSource,
  OtherIncomeYearResult,
  PflegezusatzversicherungConfig,
  RisikolebensversicherungConfig,
} from './types'

// Ertragsanteil table according to § 22 Nr. 1 Satz 3 Buchstabe a Doppelbuchstabe bb EStG
// Maps age ranges to their taxable percentage
const ERTRAGSANTEIL_TABLE: Array<{ maxAge: number; percentage: number }> = [
  { maxAge: 1, percentage: 59 },
  { maxAge: 2, percentage: 58 },
  { maxAge: 3, percentage: 57 },
  { maxAge: 4, percentage: 56 },
  { maxAge: 5, percentage: 55 },
  { maxAge: 6, percentage: 54 },
  { maxAge: 7, percentage: 53 },
  { maxAge: 8, percentage: 52 },
  { maxAge: 9, percentage: 51 },
  { maxAge: 10, percentage: 50 },
  { maxAge: 11, percentage: 49 },
  { maxAge: 12, percentage: 48 },
  { maxAge: 13, percentage: 47 },
  { maxAge: 14, percentage: 46 },
  { maxAge: 15, percentage: 45 },
  { maxAge: 16, percentage: 44 },
  { maxAge: 17, percentage: 43 },
  { maxAge: 27, percentage: 42 },
  { maxAge: 31, percentage: 40 },
  { maxAge: 36, percentage: 38 },
  { maxAge: 41, percentage: 36 },
  { maxAge: 46, percentage: 34 },
  { maxAge: 51, percentage: 32 },
  { maxAge: 56, percentage: 30 },
  { maxAge: 61, percentage: 28 },
  { maxAge: 63, percentage: 26 },
  { maxAge: 64, percentage: 25 },
  { maxAge: 65, percentage: 24 },
  { maxAge: 66, percentage: 23 },
  { maxAge: 67, percentage: 22 },
  { maxAge: Infinity, percentage: 21 }, // Age 68+
]

// Helper: Get Ertragsanteil (taxable portion) for BU-Rente based on age at disability start
// Based on § 22 EStG - Leibrenten-Besteuerung
function getErtragsanteil(ageAtDisabilityStart: number): number {
  // Returns the percentage of the pension that is subject to taxation
  const entry = ERTRAGSANTEIL_TABLE.find(item => ageAtDisabilityStart <= item.maxAge)
  return entry?.percentage ?? 21 // Default to 21% for ages 68+
}

// Helper: Calculate BU-Rente status
function calculateBURenteStatus(
  config: BURenteConfig,
  year: number,
  grossAnnualAmount: number,
): {
  isActive: boolean
  age: number
  ertragsanteilPercent: number
  taxableAmount: number
  endReason?: string
} {
  const age = year - config.birthYear
  let isActive = true
  let endReason: string | undefined

  // Check if BU benefits have started
  if (year < config.disabilityStartYear) {
    isActive = false
    endReason = 'BU-Leistungen noch nicht begonnen'
  }
  // Check if BU benefits have ended
  else if (config.disabilityEndYear !== null && year > config.disabilityEndYear) {
    isActive = false
    endReason = 'BU-Leistungen beendet'
  }

  // Calculate taxable amount based on Leibrenten-Besteuerung
  const ertragsanteilPercent = config.applyLeibrentenBesteuerung ? getErtragsanteil(config.ageAtDisabilityStart) : 100

  // Only the Ertragsanteil is taxable, the rest is tax-free
  const taxableAmount = (grossAnnualAmount * ertragsanteilPercent) / 100

  return {
    isActive,
    age,
    ertragsanteilPercent,
    taxableAmount,
    endReason,
  }
}

export function applyBURenteLogic(
  source: OtherIncomeSource,
  year: number,
  amounts: { grossMonthlyAmount: number; grossAnnualAmount: number },
): {
  grossMonthlyAmount: number
  grossAnnualAmount: number
  buRenteDetails?: OtherIncomeYearResult['buRenteDetails']
} {
  if (source.type !== 'bu_rente' || !source.buRenteConfig) {
    return amounts
  }

  const status = calculateBURenteStatus(source.buRenteConfig, year, amounts.grossAnnualAmount)
  if (!status.isActive) {
    return {
      grossMonthlyAmount: 0,
      grossAnnualAmount: 0,
      buRenteDetails: status,
    }
  }

  return {
    ...amounts,
    buRenteDetails: status,
  }
}

// Helper: Calculate Kapitallebensversicherung status and taxation
function calculateKapitallebensversicherungStatus(
  config: KapitallebensversicherungConfig,
  year: number,
): {
  isPayoutYear: boolean
  ageAtPayout: number
  investmentGains: number
  taxableGains: number
  taxExemptionPercent: number
  notes?: string
} {
  const ageAtPayout = year - config.birthYear
  const isPayoutYear = year === config.policyMaturityYear
  const investmentGains = config.totalPayoutAmount - config.totalPremiumsPaid
  const policyDuration = config.policyMaturityYear - config.policyStartYear

  let taxableGains = investmentGains
  let taxExemptionPercent = 0
  let notes: string | undefined

  // German tax rules for Kapitallebensversicherung (§ 20 Abs. 1 Nr. 6 EStG)
  // Tax-free if:
  // 1. Policy held for at least 12 years, AND
  // 2. Payout occurs after age 60 (for policies taken out before 2012) or age 62 (after 2011), AND
  // 3. Premiums paid for at least 5 years

  const meetsAgeCriteria = ageAtPayout >= 60 // Simplified: using age 60 as threshold
  const meetsDurationCriteria = policyDuration >= 12

  if (config.applyTaxFreePortionAfter12Years && meetsDurationCriteria && meetsAgeCriteria) {
    // 100% tax-free
    taxableGains = 0
    taxExemptionPercent = 100
    notes = 'Steuerfrei nach § 20 Abs. 1 Nr. 6 EStG (12+ Jahre Laufzeit, Auszahlung nach Alter 60)'
  } else if (config.qualifiesForHalbeinkuenfte) {
    // Halbeinkünfteverfahren: 50% tax exemption (older policies)
    taxableGains = investmentGains * 0.5
    taxExemptionPercent = 50
    notes = 'Halbeinkünfteverfahren (50% steuerfrei)'
  } else {
    // Full taxation of gains
    taxableGains = investmentGains
    taxExemptionPercent = 0
    notes = 'Volle Besteuerung der Erträge'
  }

  return {
    isPayoutYear,
    ageAtPayout,
    investmentGains: Math.max(0, investmentGains),
    taxableGains: Math.max(0, taxableGains),
    taxExemptionPercent,
    notes,
  }
}

export function applyKapitallebensversicherungLogic(
  source: OtherIncomeSource,
  year: number,
  amounts: { grossMonthlyAmount: number; grossAnnualAmount: number },
): {
  grossMonthlyAmount: number
  grossAnnualAmount: number
  kapitallebensversicherungDetails?: OtherIncomeYearResult['kapitallebensversicherungDetails']
} {
  if (source.type !== 'kapitallebensversicherung' || !source.kapitallebensversicherungConfig) {
    return amounts
  }

  const status = calculateKapitallebensversicherungStatus(source.kapitallebensversicherungConfig, year)

  // Only pay out in the maturity year
  if (!status.isPayoutYear) {
    return {
      grossMonthlyAmount: 0,
      grossAnnualAmount: 0,
      kapitallebensversicherungDetails: status,
    }
  }

  // The gross amount should be the total payout
  return {
    grossMonthlyAmount: source.kapitallebensversicherungConfig.totalPayoutAmount / 12,
    grossAnnualAmount: source.kapitallebensversicherungConfig.totalPayoutAmount,
    kapitallebensversicherungDetails: status,
  }
}

// Helper: Calculate Pflegezusatzversicherung (Long-term Care Insurance) status and benefits
function calculatePflegezusatzversicherungStatus(
  config: PflegezusatzversicherungConfig,
  year: number,
  grossAnnualAmount: number,
): {
  isActive: boolean
  age: number
  pflegegrad: 1 | 2 | 3 | 4 | 5
  monthlyBenefit: number
  annualPremiumsCost: number
  taxDeductionBenefit: number
  netBenefit: number
  endReason?: string
} {
  const age = year - config.birthYear
  let isActive = true
  let endReason: string | undefined

  // Check if care need has started
  if (year < config.careStartYear) {
    isActive = false
    endReason = 'Pflegebedarf noch nicht eingetreten'
  }
  // Check if care need has ended
  else if (config.careEndYear !== null && year > config.careEndYear) {
    isActive = false
    endReason = 'Pflegebedarf beendet'
  }

  // Calculate monthly benefit based on Pflegegrad and gross annual amount
  // The gross annual amount represents the monthly benefit * 12
  const monthlyBenefit = isActive ? grossAnnualAmount / 12 : 0

  // Annual premiums are always paid (until care starts or policy ends)
  const annualPremiumsCost = config.monthlyPremium * 12

  // Tax deduction benefit: Pflegepflichtversicherung premiums are tax-deductible as Vorsorgeaufwendungen
  // Maximum deduction according to § 10 Abs. 1 Nr. 3 EStG
  // Simplified: Use the configured max annual deduction or actual premiums, whichever is lower
  const taxDeductionBenefit = config.applyTaxBenefits
    ? Math.min(annualPremiumsCost, config.maxAnnualTaxDeduction)
    : 0

  // Net benefit: Benefits received minus premiums paid, plus tax deduction benefit
  const netBenefit = monthlyBenefit * 12 - annualPremiumsCost + taxDeductionBenefit

  return {
    isActive,
    age,
    pflegegrad: config.pflegegrad,
    monthlyBenefit,
    annualPremiumsCost,
    taxDeductionBenefit,
    netBenefit,
    endReason,
  }
}

export function applyPflegezusatzversicherungLogic(
  source: OtherIncomeSource,
  year: number,
  amounts: { grossMonthlyAmount: number; grossAnnualAmount: number },
): {
  grossMonthlyAmount: number
  grossAnnualAmount: number
  pflegezusatzversicherungDetails?: OtherIncomeYearResult['pflegezusatzversicherungDetails']
} {
  if (source.type !== 'pflegezusatzversicherung' || !source.pflegezusatzversicherungConfig) {
    return amounts
  }

  const status = calculatePflegezusatzversicherungStatus(
    source.pflegezusatzversicherungConfig,
    year,
    amounts.grossAnnualAmount,
  )

  // If care benefits are not active yet, return zero income (but premiums are still paid in reality)
  if (!status.isActive) {
    return {
      grossMonthlyAmount: 0,
      grossAnnualAmount: 0,
      pflegezusatzversicherungDetails: status,
    }
  }

  // Return the monthly benefit as income
  return {
    grossMonthlyAmount: status.monthlyBenefit,
    grossAnnualAmount: status.monthlyBenefit * 12,
    pflegezusatzversicherungDetails: status,
  }
}

/**
 * Calculate coverage amount for a given year and configuration
 */
function calculateTermLifeCoverageAmount(
  config: RisikolebensversicherungConfig,
  year: number,
  startYear: number,
  isActive: boolean,
): number {
  if (!isActive) return 0

  if (config.coverageType === 'level') {
    return config.coverageAmount
  }

  // Decreasing coverage
  const yearsElapsed = year - startYear
  const decreaseMultiplier = Math.pow(1 - config.annualDecreasePercent / 100, yearsElapsed)
  return Math.max(0, config.coverageAmount * decreaseMultiplier)
}

/**
 * Get base mortality rate for a given age
 */
function getTermLifeBaseMortalityRate(age: number): number {
  const baseMortalityRates: Record<number, number> = {
    20: 0.5,
    25: 0.6,
    30: 0.7,
    35: 0.9,
    40: 1.2,
    45: 1.8,
    50: 2.8,
    55: 4.5,
    60: 7.0,
    65: 11.0,
    70: 17.0,
    75: 27.0,
  }

  const ages = Object.keys(baseMortalityRates)
    .map(Number)
    .sort((a, b) => a - b)
  let closestAge = ages[0] ?? 30
  for (const ageKey of ages) {
    if (age >= ageKey) {
      closestAge = ageKey
    } else {
      break
    }
  }
  return baseMortalityRates[closestAge] ?? 1.0
}

/**
 * Calculate risk multipliers for term life insurance
 */
function calculateTermLifeRiskMultipliers(config: RisikolebensversicherungConfig): number {
  const healthMultipliers = { excellent: 0.85, good: 1.0, average: 1.15, fair: 1.35, poor: 1.7 } as const
  const smokingMultipliers = { 'non-smoker': 1.0, 'former-smoker': 1.25, smoker: 1.8 } as const

  const healthMultiplier = healthMultipliers[config.healthStatus] ?? 1.0
  const smokingMultiplier = smokingMultipliers[config.smokingStatus] ?? 1.0
  const genderMultiplier = config.gender === 'female' ? 0.85 : 1.0

  return healthMultiplier * smokingMultiplier * genderMultiplier
}

/**
 * Calculate annual premium for term life insurance based on age and risk factors
 */
function calculateTermLifeAnnualPremium(
  coverageAmount: number,
  age: number,
  config: RisikolebensversicherungConfig,
): number {
  if (coverageAmount <= 0) return 0

  const baseMortality = getTermLifeBaseMortalityRate(age)
  const riskMultipliers = calculateTermLifeRiskMultipliers(config)
  const adjustedMortality = baseMortality * riskMultipliers

  const basePremiumPer1000 = 0.8
  const riskPremium = (coverageAmount / 1000) * (adjustedMortality / 1000) * coverageAmount
  const administrativeCosts = coverageAmount * 0.0002
  const safetyMargin = 1.25

  const annualPremium =
    (riskPremium + administrativeCosts + (coverageAmount / 1000) * basePremiumPer1000) * safetyMargin
  return Math.round(annualPremium * 100) / 100
}

/**
 * Calculate total premiums paid up to a given year
 */
function calculateTotalTermLifePremiums(
  config: RisikolebensversicherungConfig,
  year: number,
  startYear: number,
  endYear: number | null,
): number {
  let total = 0
  for (let y = startYear; y <= year; y++) {
    const isYearActive = y >= startYear && (endYear === null || y <= endYear)
    if (isYearActive) {
      const yearCoverage = calculateTermLifeCoverageAmount(config, y, startYear, true)
      const yearAge = y - config.birthYear
      const yearPremium = calculateTermLifeAnnualPremium(yearCoverage, yearAge, config)
      if (yearCoverage > 0) {
        total += yearPremium
      }
    }
  }
  return total
}

/**
 * Calculate Risikolebensversicherung status for a given year
 * Uses the term-life-insurance helper module for premium calculations
 */
function calculateRisikolebensversicherungStatus(
  config: RisikolebensversicherungConfig,
  year: number,
  startYear: number,
  endYear: number | null,
): {
  isActive: boolean
  age: number
  coverageAmount: number
  annualPremium: number
  totalPremiumsPaid: number
  deathBenefitAmount: number
} {
  const age = year - config.birthYear
  const isActive = year >= startYear && (endYear === null || year <= endYear)

  const coverageAmount = calculateTermLifeCoverageAmount(config, year, startYear, isActive)
  const annualPremium = isActive ? calculateTermLifeAnnualPremium(coverageAmount, age, config) : 0
  const totalPremiumsPaid = calculateTotalTermLifePremiums(config, year, startYear, endYear)

  return {
    isActive,
    age,
    coverageAmount,
    annualPremium,
    totalPremiumsPaid,
    deathBenefitAmount: coverageAmount, // Always tax-free in Germany
  }
}

/**
 * Apply Risikolebensversicherung logic
 * Term life insurance represents a cost (negative income), not income
 */
export function applyRisikolebensversicherungLogic(
  source: OtherIncomeSource,
  year: number,
  amounts: { grossMonthlyAmount: number; grossAnnualAmount: number },
): {
  grossMonthlyAmount: number
  grossAnnualAmount: number
  risikolebensversicherungDetails?: OtherIncomeYearResult['risikolebensversicherungDetails']
} {
  if (source.type !== 'risikolebensversicherung' || !source.risikolebensversicherungConfig) {
    return amounts
  }

  const status = calculateRisikolebensversicherungStatus(
    source.risikolebensversicherungConfig,
    year,
    source.startYear,
    source.endYear,
  )

  // Term life insurance is a cost (negative income)
  // The annual premium reduces available capital
  const annualCost = status.isActive ? -status.annualPremium : 0

  return {
    grossMonthlyAmount: annualCost / 12,
    grossAnnualAmount: annualCost,
    risikolebensversicherungDetails: status,
  }
}
