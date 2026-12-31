/**
 * Wohnungsbauprämie calculation according to § 2, § 2a, and § 3 WoPG
 * (Wohnungsbau-Prämiengesetz, current German statutory rules since 2021).
 *
 * Rules:
 * - Bonus rate (Prämiensatz): 10 % (§ 3 Abs. 1 WoPG)
 * - Minimum annual eligible savings: 50 € (§ 2 Abs. 1 Nr. 1 WoPG)
 * - Maximum annual eligible savings:
 *   - Single / individual filing: 700 € (max 70 € bonus / year)
 *   - Married / joint filing: 1,400 € (max 140 € bonus / year)
 * - Taxable income (zu versteuerndes Einkommen, zvE) limit (§ 2a WoPG):
 *   - Single / individual filing: 35,000 €
 *   - Married / joint filing: 70,000 €
 */

export const WOHNUNGSBAUPRAEMIE_CONSTANTS = {
  /** Statutory bonus rate (10 %) */
  RATE: 0.1,
  /** Minimum annual savings required for eligibility in EUR (50 €) */
  MIN_ANNUAL_SAVINGS: 50,
  /** Maximum annual eligible savings for individual filing in EUR (700 €) */
  MAX_ANNUAL_SAVINGS_SINGLE: 700,
  /** Maximum annual eligible savings for joint filing in EUR (1,400 €) */
  MAX_ANNUAL_SAVINGS_COUPLE: 1_400,
  /** Maximum annual bonus for individual filing in EUR (70 €) */
  MAX_BONUS_SINGLE: 70,
  /** Maximum annual bonus for joint filing in EUR (140 €) */
  MAX_BONUS_COUPLE: 140,
  /** Taxable income (zvE) limit for individual filing in EUR (35,000 €) */
  INCOME_LIMIT_SINGLE: 35_000,
  /** Taxable income (zvE) limit for joint filing in EUR (70,000 €) */
  INCOME_LIMIT_COUPLE: 70_000,
} as const

export type WohnungsbaupraemieFilingMode = 'individual' | 'couple'

export interface WohnungsbaupraemieInput {
  /** Annual housing-savings contribution in EUR */
  annualSavings: number
  /** Taxable income (zu versteuerndes Einkommen, zvE) in EUR */
  taxableIncome: number
  /** Filing status ('individual' or 'couple') */
  filingMode: WohnungsbaupraemieFilingMode
}

export interface WohnungsbaupraemieResult {
  /** Normalized non-negative annual savings contribution in EUR */
  annualSavings: number
  /** Whether taxable income is within the statutory limit */
  isIncomeEligible: boolean
  /** Whether annual savings meet the 50 € minimum */
  meetsMinimumSavings: boolean
  /** Whether the user receives a non-zero bonus */
  isEligible: boolean
  /** Eligible annual savings amount capped at 700 € / 1,400 € (0 € if ineligible) */
  eligibleSavings: number
  /** Annual Wohnungsbauprämie in EUR */
  annualBonus: number
  /** Applicable taxable income limit in EUR */
  incomeLimit: number
  /** Applicable maximum eligible savings in EUR */
  maxEligibleSavings: number
  /** Statutory bonus rate (0.1) */
  rate: number
}

export interface WohnungsbaupraemieProjectionInput extends WohnungsbaupraemieInput {
  /** Contract duration in years */
  years: number
  /** Annual interest rate as decimal (e.g. 0.01 for 1 %) */
  annualInterestRate: number
}

export interface WohnungsbaupraemieProjectionResult extends WohnungsbaupraemieResult {
  /** Normalized duration in years */
  years: number
  /** Total own contributions over all years in EUR */
  totalOwnContributions: number
  /** Total Wohnungsbauprämie received over all years in EUR */
  totalBonus: number
  /** Total interest earned (on contributions and bonus) in EUR */
  totalInterest: number
  /** Final capital at the end of the contract in EUR */
  finalCapital: number
}

/**
 * Returns the statutory zvE income limit for the given filing mode (§ 2a WoPG).
 */
export function getWohnungsbaupraemieIncomeLimit(
  filingMode: WohnungsbaupraemieFilingMode = 'individual',
): number {
  return filingMode === 'couple'
    ? WOHNUNGSBAUPRAEMIE_CONSTANTS.INCOME_LIMIT_COUPLE
    : WOHNUNGSBAUPRAEMIE_CONSTANTS.INCOME_LIMIT_SINGLE
}

/**
 * Returns the maximum annual eligible savings for the given filing mode (§ 3 Abs. 2 WoPG).
 */
export function getWohnungsbaupraemieMaxSavings(
  filingMode: WohnungsbaupraemieFilingMode = 'individual',
): number {
  return filingMode === 'couple'
    ? WOHNUNGSBAUPRAEMIE_CONSTANTS.MAX_ANNUAL_SAVINGS_COUPLE
    : WOHNUNGSBAUPRAEMIE_CONSTANTS.MAX_ANNUAL_SAVINGS_SINGLE
}

/**
 * Calculates the annual Wohnungsbauprämie (§ 2, § 2a, § 3 WoPG).
 */
export function calculateWohnungsbaupraemie(
  input: WohnungsbaupraemieInput,
): WohnungsbaupraemieResult {
  const filingMode = input.filingMode ?? 'individual'
  const incomeLimit = getWohnungsbaupraemieIncomeLimit(filingMode)
  const maxEligibleSavings = getWohnungsbaupraemieMaxSavings(filingMode)

  const annualSavings = Number.isFinite(input.annualSavings) ? Math.max(0, input.annualSavings) : 0
  const taxableIncome = Number.isFinite(input.taxableIncome) ? Math.max(0, input.taxableIncome) : 0

  const isIncomeEligible = taxableIncome <= incomeLimit
  const meetsMinimumSavings = annualSavings >= WOHNUNGSBAUPRAEMIE_CONSTANTS.MIN_ANNUAL_SAVINGS
  const isEligible = isIncomeEligible && meetsMinimumSavings

  if (!isEligible) {
    return {
      annualSavings,
      isIncomeEligible,
      meetsMinimumSavings,
      isEligible: false,
      eligibleSavings: 0,
      annualBonus: 0,
      incomeLimit,
      maxEligibleSavings,
      rate: WOHNUNGSBAUPRAEMIE_CONSTANTS.RATE,
    }
  }

  const eligibleSavings = Math.min(annualSavings, maxEligibleSavings)
  const annualBonus = Math.round(eligibleSavings * WOHNUNGSBAUPRAEMIE_CONSTANTS.RATE * 100) / 100

  return {
    annualSavings,
    isIncomeEligible,
    meetsMinimumSavings,
    isEligible: true,
    eligibleSavings,
    annualBonus,
    incomeLimit,
    maxEligibleSavings,
    rate: WOHNUNGSBAUPRAEMIE_CONSTANTS.RATE,
  }
}

/**
 * Projects cumulative Wohnungsbauprämie and compound capital over multiple years.
 */
export function projectWohnungsbaupraemie(
  input: WohnungsbaupraemieProjectionInput,
): WohnungsbaupraemieProjectionResult {
  const base = calculateWohnungsbaupraemie(input)
  const years = Number.isFinite(input.years) ? Math.max(0, Math.floor(input.years)) : 0
  const rate = Number.isFinite(input.annualInterestRate) ? Math.max(0, input.annualInterestRate) : 0

  let capital = 0
  for (let y = 0; y < years; y++) {
    capital = (capital + base.annualSavings + base.annualBonus) * (1 + rate)
  }

  const totalOwnContributions = Math.round(base.annualSavings * years * 100) / 100
  const totalBonus = Math.round(base.annualBonus * years * 100) / 100
  const finalCapital = Math.round(capital * 100) / 100
  const totalInterest = Math.round((finalCapital - totalOwnContributions - totalBonus) * 100) / 100

  return {
    ...base,
    years,
    totalOwnContributions,
    totalBonus,
    totalInterest,
    finalCapital,
  }
}

/**
 * Creates default input values for the Wohnungsbauprämie calculator.
 */
export function createDefaultWohnungsbaupraemieInput(): WohnungsbaupraemieProjectionInput {
  return {
    annualSavings: 700,
    taxableIncome: 30_000,
    filingMode: 'individual',
    years: 7,
    annualInterestRate: 0.01,
  }
}
