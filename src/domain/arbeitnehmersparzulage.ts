/**
 * Arbeitnehmersparzulage for vermögenswirksame Leistungen (VL) in equity fund savings plans
 * according to § 13 5. VermBG (including Zukunftsfinanzierungsgesetz 2024).
 *
 * Rules for Beteiligungssparpläne / Aktienfonds (§ 2 Abs. 1 Nr. 1, § 13 Abs. 1 & 2 5. VermBG):
 * - Fördersatz (bonus rate): 20 %
 * - Maximale geförderte VL-Einzahlung: 400 € pro Jahr (= max. 80 € Arbeitnehmersparzulage / Jahr)
 * - Einkommensgrenze (zu versteuerndes Einkommen, zvE) seit 2024:
 *   - Alleinstehende (Einzelveranlagung): 40.000 €
 *   - Ehepaare / Lebenspartner (Zusammenveranlagung): 80.000 €
 */

export const ARBEITNEHMERSPARZULAGE_CONSTANTS = {
  /** Bonus rate for equity fund VL savings plans (20 %) */
  RATE: 0.2,
  /** Maximum eligible annual VL contribution in EUR (400 €) */
  MAX_VL_ANNUAL: 400,
  /** Maximum annual Arbeitnehmersparzulage in EUR (80 €) */
  MAX_BONUS_ANNUAL: 80,
  /** Taxable income (zvE) limit for individuals in EUR (40,000 € since 2024) */
  INCOME_LIMIT_SINGLE: 40_000,
  /** Taxable income (zvE) limit for couples in EUR (80,000 € since 2024) */
  INCOME_LIMIT_COUPLE: 80_000,
} as const

export type ArbeitnehmersparzulagePlanningMode = 'individual' | 'couple'

export interface ArbeitnehmersparzulageInput {
  /** Annual vermögenswirksame Leistungen (VL) contribution in EUR */
  annualVlAmount: number
  /** Taxable income (zu versteuerndes Einkommen, zvE) in EUR (optional; if omitted, assumed within limit) */
  taxableIncome?: number
  /** Assessment / planning mode for income limit ('individual' = 40,000 €, 'couple' = 80,000 €) */
  planningMode?: ArbeitnehmersparzulagePlanningMode
}

export interface ArbeitnehmersparzulageResult {
  /** Normalized non-negative annual VL contribution in EUR */
  annualVlAmount: number
  /** Eligible VL amount capped at 400 € if income is within limit, 0 € otherwise */
  eligibleVlAmount: number
  /** Calculated annual Arbeitnehmersparzulage in EUR (max 80 €, 0 € if above income limit) */
  annualBonus: number
  /** Whether the taxable income is within the statutory limit */
  isEligible: boolean
  /** Applicable taxable income limit in EUR (40,000 € or 80,000 €) */
  incomeLimit: number
  /** Applied bonus rate (0.2) */
  rate: number
}

/**
 * Returns the statutory zvE income limit for the Arbeitnehmersparzulage (§ 13 Abs. 1 5. VermBG).
 */
export function getArbeitnehmersparzulageIncomeLimit(
  planningMode: ArbeitnehmersparzulagePlanningMode = 'individual',
): number {
  return planningMode === 'couple'
    ? ARBEITNEHMERSPARZULAGE_CONSTANTS.INCOME_LIMIT_COUPLE
    : ARBEITNEHMERSPARZULAGE_CONSTANTS.INCOME_LIMIT_SINGLE
}

/**
 * Checks whether the given taxable income (zvE) does not exceed the Arbeitnehmersparzulage limit.
 * If `taxableIncome` is omitted, eligibility is assumed (`true`).
 */
export function isEligibleForArbeitnehmersparzulage(
  taxableIncome: number | undefined,
  planningMode: ArbeitnehmersparzulagePlanningMode = 'individual',
): boolean {
  if (taxableIncome === undefined || !Number.isFinite(taxableIncome)) {
    return true
  }
  return taxableIncome <= getArbeitnehmersparzulageIncomeLimit(planningMode)
}

/**
 * Calculates the annual Arbeitnehmersparzulage for vermögenswirksame Leistungen (VL)
 * invested in an equity fund savings plan (§ 13 5. VermBG).
 */
export function calculateArbeitnehmersparzulage(
  input: ArbeitnehmersparzulageInput,
): ArbeitnehmersparzulageResult {
  const planningMode = input.planningMode ?? 'individual'
  const incomeLimit = getArbeitnehmersparzulageIncomeLimit(planningMode)
  const normalizedVl = Number.isFinite(input.annualVlAmount) ? Math.max(0, input.annualVlAmount) : 0
  const isEligible = isEligibleForArbeitnehmersparzulage(input.taxableIncome, planningMode)

  if (!isEligible || normalizedVl <= 0) {
    return {
      annualVlAmount: normalizedVl,
      eligibleVlAmount: 0,
      annualBonus: 0,
      isEligible,
      incomeLimit,
      rate: ARBEITNEHMERSPARZULAGE_CONSTANTS.RATE,
    }
  }

  const eligibleVlAmount = Math.min(normalizedVl, ARBEITNEHMERSPARZULAGE_CONSTANTS.MAX_VL_ANNUAL)
  const annualBonus = Math.round(eligibleVlAmount * ARBEITNEHMERSPARZULAGE_CONSTANTS.RATE * 100) / 100

  return {
    annualVlAmount: normalizedVl,
    eligibleVlAmount,
    annualBonus,
    isEligible,
    incomeLimit,
    rate: ARBEITNEHMERSPARZULAGE_CONSTANTS.RATE,
  }
}

/**
 * Calculates the cumulative Arbeitnehmersparzulage over a given number of years.
 */
export function calculateTotalArbeitnehmersparzulage(
  annualVlAmount: number,
  years: number,
  taxableIncome?: number,
  planningMode: ArbeitnehmersparzulagePlanningMode = 'individual',
): number {
  if (!Number.isFinite(years) || years <= 0) {
    return 0
  }
  const { annualBonus } = calculateArbeitnehmersparzulage({
    annualVlAmount,
    taxableIncome,
    planningMode,
  })
  return Math.round(annualBonus * years * 100) / 100
}
