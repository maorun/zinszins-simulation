/**
 * Statutory family co-insurance (§ 10 SGB V) income limit checker.
 *
 * Checks whether a family member's monthly Gesamteinkommen (total relevant income)
 * stays within the statutory threshold for free GKV Familienversicherung.
 */

export const FAMILY_COINSURANCE_REGULAR_LIMITS: Record<number, number> = {
  2024: 505,
  2025: 535,
  2026: 565,
}

export const FAMILY_COINSURANCE_MINIJOB_LIMITS: Record<number, number> = {
  2024: 538,
  2025: 556,
  2026: 603,
}

export const DEFAULT_SPARER_PAUSCHBETRAG = 1000
export const DEFAULT_FAMILY_COINSURANCE_YEAR = 2026

export interface FamilyCoInsuranceInput {
  /** Assessment year (e.g. 2024, 2025, 2026) */
  year: number
  /** Annual gross capital gains in EUR (before Sparer-Pauschbetrag) */
  annualGrossCapitalGains: number
  /** Sparer-Pauschbetrag in EUR (default: 1.000 EUR) */
  sparerPauschbetrag?: number
  /** Annual rental income (Einkünfte aus Vermietung und Verpachtung) in EUR */
  annualRentalIncome: number
  /** Annual other relevant income in EUR */
  annualOtherIncome: number
  /** Optional monthly Minijob income in EUR (applies Minijob limit when > 0) */
  minijobMonthlyIncome?: number
  /** Optional configurable override for the monthly income limit in EUR */
  monthlyLimitOverride?: number
}

export interface FamilyCoInsuranceResult {
  /** Assessment year used */
  year: number
  /** Statutory or overridden monthly limit in EUR */
  monthlyLimit: number
  /** Annualized limit (monthlyLimit * 12) in EUR */
  annualLimit: number
  /** Whether the higher Minijob threshold is active */
  isMinijobActive: boolean
  /** Capital gains after deducting Sparer-Pauschbetrag (min 0) in EUR/year */
  taxableCapitalGains: number
  /** Monthly taxable capital gains in EUR */
  monthlyCapitalGains: number
  /** Monthly rental income in EUR */
  monthlyRentalIncome: number
  /** Monthly other income in EUR */
  monthlyOtherIncome: number
  /** Monthly Minijob income in EUR */
  minijobMonthlyIncome: number
  /** Total monthly relevant income (Gesamteinkommen) in EUR */
  monthlyRelevantIncome: number
  /** Total annual relevant income in EUR */
  annualRelevantIncome: number
  /** True if monthlyRelevantIncome <= monthlyLimit */
  withinLimit: boolean
  /** Positive = remaining monthly headroom (margin); negative = monthly excess over limit */
  monthlyMarginOrExcess: number
  /** Positive = remaining annual headroom (margin); negative = annual excess over limit */
  annualMarginOrExcess: number
  /** True when the limit is exceeded and own GKV/PV contributions are triggered */
  triggersOwnContribution: boolean
}

/**
 * Returns the statutory monthly family co-insurance limit for the given year.
 * Falls back to 2024 for earlier years and 2026 for later years.
 */
export function getStatutoryFamilyCoInsuranceLimit(year: number, isMinijobActive = false): number {
  const limits = isMinijobActive ? FAMILY_COINSURANCE_MINIJOB_LIMITS : FAMILY_COINSURANCE_REGULAR_LIMITS
  if (year in limits) {
    return limits[year]
  }
  return year < 2024 ? limits[2024] : limits[2026]
}

/**
 * Returns default input values for the family co-insurance limit checker.
 */
export function getDefaultFamilyCoInsuranceInput(): FamilyCoInsuranceInput {
  return {
    year: DEFAULT_FAMILY_COINSURANCE_YEAR,
    annualGrossCapitalGains: 3000,
    sparerPauschbetrag: DEFAULT_SPARER_PAUSCHBETRAG,
    annualRentalIncome: 0,
    annualOtherIncome: 0,
    minijobMonthlyIncome: 0,
  }
}

/**
 * Deterministic check of the § 10 SGB V family co-insurance income limit.
 */
export function checkFamilyCoInsuranceLimit(input: FamilyCoInsuranceInput): FamilyCoInsuranceResult {
  const annualGrossCapitalGains = Math.max(0, input.annualGrossCapitalGains)
  const sparerPauschbetrag = Math.max(0, input.sparerPauschbetrag ?? DEFAULT_SPARER_PAUSCHBETRAG)
  const annualRentalIncome = Math.max(0, input.annualRentalIncome)
  const annualOtherIncome = Math.max(0, input.annualOtherIncome)
  const minijobMonthlyIncome = Math.max(0, input.minijobMonthlyIncome ?? 0)
  const isMinijobActive = minijobMonthlyIncome > 0

  const monthlyLimit =
    input.monthlyLimitOverride !== undefined
      ? Math.max(0, input.monthlyLimitOverride)
      : getStatutoryFamilyCoInsuranceLimit(input.year, isMinijobActive)

  const taxableCapitalGains = Math.max(0, annualGrossCapitalGains - sparerPauschbetrag)
  const monthlyCapitalGains = taxableCapitalGains / 12
  const monthlyRentalIncome = annualRentalIncome / 12
  const monthlyOtherIncome = annualOtherIncome / 12
  const monthlyRelevantIncome =
    (taxableCapitalGains + annualRentalIncome + annualOtherIncome) / 12 + minijobMonthlyIncome

  const withinLimit = monthlyRelevantIncome <= monthlyLimit + 1e-9
  const monthlyMarginOrExcess = monthlyLimit - monthlyRelevantIncome
  const annualLimit = monthlyLimit * 12
  const annualRelevantIncome = monthlyRelevantIncome * 12
  const annualMarginOrExcess = annualLimit - annualRelevantIncome

  return {
    year: input.year,
    monthlyLimit,
    annualLimit,
    isMinijobActive,
    taxableCapitalGains,
    monthlyCapitalGains,
    monthlyRentalIncome,
    monthlyOtherIncome,
    minijobMonthlyIncome,
    monthlyRelevantIncome,
    annualRelevantIncome,
    withinLimit,
    monthlyMarginOrExcess,
    annualMarginOrExcess,
    triggersOwnContribution: !withinLimit,
  }
}
