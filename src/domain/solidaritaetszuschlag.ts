/**
 * Solidaritätszuschlag (Solidarity Surcharge) Calculation Helper
 *
 * Implements the German Solidaritätszuschlag calculation according to the
 * Solidaritätszuschlaggesetz (SolzG 1995) with the 2021 reform and annual
 * Freigrenze adjustments (§ 3 Abs. 3, § 4 SolzG 1995).
 *
 * @see https://www.gesetze-im-internet.de/solzg_1995/
 */

/**
 * Per-year Solidaritätszuschlag thresholds according to § 3 Abs. 3 and § 4 SolzG 1995.
 * The Gleitzone (Milderungszone) upper limit is the point where 5.5% of income tax
 * equals 11.9% of (incomeTax - freigrenze): Math.floor(freigrenze * 119 / 64).
 */
export interface SoliYearThresholds {
  /** Tax year (Veranlagungszeitraum) */
  year: number
  /** Freigrenze for individual assessment (Einzelveranlagung) in EUR */
  freigrenzeIndividual: number
  /** Freigrenze for joint assessment (Zusammenveranlagung) in EUR */
  freigrenzeCouple: number
  /** Upper limit of Gleitzone for individual assessment in EUR */
  gleitzoneUpperIndividual: number
  /** Upper limit of Gleitzone for joint assessment in EUR */
  gleitzoneUpperCouple: number
}

/**
 * Official Solidaritätszuschlag thresholds by tax year (§ 3 Abs. 3 SolzG 1995),
 * sorted ascending by year.
 */
export const SOLI_THRESHOLDS: readonly SoliYearThresholds[] = [
  {
    year: 2021,
    freigrenzeIndividual: 16956,
    freigrenzeCouple: 33912,
    gleitzoneUpperIndividual: 31527,
    gleitzoneUpperCouple: 63055,
  },
  {
    year: 2023,
    freigrenzeIndividual: 17543,
    freigrenzeCouple: 35086,
    gleitzoneUpperIndividual: 32619,
    gleitzoneUpperCouple: 65238,
  },
  {
    year: 2024,
    freigrenzeIndividual: 18130,
    freigrenzeCouple: 36260,
    gleitzoneUpperIndividual: 33710,
    gleitzoneUpperCouple: 67420,
  },
  {
    year: 2025,
    freigrenzeIndividual: 19950,
    freigrenzeCouple: 39900,
    gleitzoneUpperIndividual: 37094,
    gleitzoneUpperCouple: 74189,
  },
  {
    year: 2026,
    freigrenzeIndividual: 20350,
    freigrenzeCouple: 40700,
    gleitzoneUpperIndividual: 37838,
    gleitzoneUpperCouple: 75676,
  },
]

/** Latest tax year with explicit Soli thresholds. Later years use this entry. */
export const LATEST_SOLI_YEAR = SOLI_THRESHOLDS[SOLI_THRESHOLDS.length - 1].year

const LATEST_SOLI_THRESHOLDS = SOLI_THRESHOLDS[SOLI_THRESHOLDS.length - 1]

/**
 * Select the Solidaritätszuschlag thresholds for a given tax year.
 * Years before the first entry use the first entry; later or non-finite years use the latest entry.
 */
export function getSoliThresholds(year: number = LATEST_SOLI_YEAR): SoliYearThresholds {
  if (!Number.isFinite(year)) {
    return LATEST_SOLI_THRESHOLDS
  }
  let selected = SOLI_THRESHOLDS[0]
  for (const entry of SOLI_THRESHOLDS) {
    if (entry.year <= year) {
      selected = entry
    }
  }
  return selected
}

/**
 * Solidaritätszuschlag constants for the latest supported tax year (2026)
 */
export const SOLI_CONSTANTS = {
  /** Soli rate: 5.5% of income tax */
  SOLI_RATE: 0.055,

  /** Gleitzone (Milderungszone) factor: 11.9% of income tax exceeding Freigrenze (§ 4 SolzG 1995) */
  GLEITZONE_FACTOR: 0.119,

  /** Freigrenze (exemption threshold) for singles in latest tax year */
  FREIGRENZE_INDIVIDUAL: LATEST_SOLI_THRESHOLDS.freigrenzeIndividual,

  /** Freigrenze for married couples/partners in latest tax year */
  FREIGRENZE_COUPLE: LATEST_SOLI_THRESHOLDS.freigrenzeCouple,

  /** Upper limit of Gleitzone (transition zone) for singles in latest tax year */
  GLEITZONE_UPPER_INDIVIDUAL: LATEST_SOLI_THRESHOLDS.gleitzoneUpperIndividual,

  /** Upper limit of Gleitzone for married couples/partners in latest tax year */
  GLEITZONE_UPPER_COUPLE: LATEST_SOLI_THRESHOLDS.gleitzoneUpperCouple,
} as const

/**
 * Planning mode for Soli calculation
 * Determines which Freigrenze and Gleitzone thresholds to use
 */
export type SoliPlanningMode = 'individual' | 'couple'

/**
 * Result of Solidaritätszuschlag calculation
 */
export interface SoliCalculationResult {
  /** Calculated Solidaritätszuschlag amount in euros */
  soli: number

  /** Income tax amount on which Soli is calculated */
  incomeTax: number

  /** Effective Soli rate (soli / incomeTax) */
  effectiveSoliRate: number

  /** Zone in which the calculation falls */
  zone: 'below_freigrenze' | 'gleitzone' | 'full_soli'

  /** Whether the taxpayer is in the exemption zone (no Soli) */
  isExempt: boolean

  /** Freigrenze threshold used for this calculation */
  freigrenze: number

  /** Upper limit of Gleitzone used for this calculation */
  gleitzoneUpper: number

  /** Detailed calculation breakdown for educational purposes */
  calculation: {
    /** Amount of Soli saved due to Freigrenze or Gleitzone */
    soliSaved: number

    /** Soli that would be paid without 2021 reform */
    soliWithoutReform: number

    /** Description of how Soli was calculated */
    explanation: string
  }
}

/**
 * Calculate Soli for income below Freigrenze (exemption zone)
 */
function calculateExemptionZoneSoli(
  incomeTax: number,
  freigrenze: number,
  gleitzoneUpper: number,
): SoliCalculationResult {
  const soliWithoutReform = incomeTax * SOLI_CONSTANTS.SOLI_RATE

  return {
    soli: 0,
    incomeTax,
    effectiveSoliRate: 0,
    zone: 'below_freigrenze',
    isExempt: true,
    freigrenze,
    gleitzoneUpper,
    calculation: {
      soliSaved: soliWithoutReform,
      soliWithoutReform,
      explanation: `Einkommensteuer (${incomeTax.toFixed(2)} €) liegt unter der Freigrenze (${freigrenze.toFixed(2)} €). Kein Solidaritätszuschlag.`,
    },
  }
}

/**
 * Calculate Soli in Gleitzone (transition zone)
 */
function calculateGleitzoneSoli(
  incomeTax: number,
  freigrenze: number,
  gleitzoneUpper: number,
): SoliCalculationResult {
  const excessOverFreigrenze = incomeTax - freigrenze
  const gleitzoneFactor = 0.119 // Approximately 2 × SOLI_RATE

  const soli = excessOverFreigrenze * gleitzoneFactor
  const effectiveSoliRate = soli / incomeTax
  const soliWithoutReform = incomeTax * SOLI_CONSTANTS.SOLI_RATE

  return {
    soli,
    incomeTax,
    effectiveSoliRate,
    zone: 'gleitzone',
    isExempt: false,
    freigrenze,
    gleitzoneUpper,
    calculation: {
      soliSaved: soliWithoutReform - soli,
      soliWithoutReform,
      explanation: `Einkommensteuer (${incomeTax.toFixed(2)} €) liegt in der Gleitzone (${freigrenze.toFixed(2)} € - ${gleitzoneUpper.toFixed(2)} €). Reduzierter Soli: (${excessOverFreigrenze.toFixed(2)} €) × 11,9% = ${soli.toFixed(2)} €. Ersparnis gegenüber vollem Soli: ${(soliWithoutReform - soli).toFixed(2)} €.`,
    },
  }
}

/**
 * Calculate full Soli (above Gleitzone)
 */
function calculateFullSoli(incomeTax: number, freigrenze: number, gleitzoneUpper: number): SoliCalculationResult {
  const soli = incomeTax * SOLI_CONSTANTS.SOLI_RATE
  const effectiveSoliRate = SOLI_CONSTANTS.SOLI_RATE

  return {
    soli,
    incomeTax,
    effectiveSoliRate,
    zone: 'full_soli',
    isExempt: false,
    freigrenze,
    gleitzoneUpper,
    calculation: {
      soliSaved: 0,
      soliWithoutReform: soli,
      explanation: `Einkommensteuer (${incomeTax.toFixed(2)} €) liegt über der Gleitzone (${gleitzoneUpper.toFixed(2)} €). Voller Solidaritätszuschlag: ${incomeTax.toFixed(2)} € × 5,5% = ${soli.toFixed(2)} €.`,
    },
  }
}

/**
 * Calculate Solidaritätszuschlag (Solidarity Surcharge) according to German law
 *
 * Implements the 2021 reform with Freigrenze and Gleitzone:
 * - Below Freigrenze: No Soli
 * - In Gleitzone: Reduced Soli with gradual phase-in
 * - Above Gleitzone: Full 5.5% Soli on entire income tax
 *
 * @param incomeTax - Income tax (Einkommensteuer) in euros
 * @param planningMode - 'individual' or 'couple' to determine thresholds
 * @param year - Tax year (Veranlagungszeitraum). Defaults to latest known year.
 * @returns Detailed Soli calculation result
 *
 * @example
 * // Individual with €10,000 income tax (below Freigrenze)
 * const result1 = calculateSolidaritaetszuschlag(10000, 'individual')
 * // result1.soli = 0, result1.isExempt = true
 *
 * @example
 * // Individual with €25,000 income tax (in Gleitzone)
 * const result2 = calculateSolidaritaetszuschlag(25000, 'individual')
 * // result2.soli = reduced amount, result2.zone = 'gleitzone'
 *
 * @example
 * // Individual with €50,000 income tax (above Gleitzone)
 * const result3 = calculateSolidaritaetszuschlag(50000, 'individual')
 * // result3.soli = 2750 (5.5% of 50000), result3.zone = 'full_soli'
 */
export function calculateSolidaritaetszuschlag(
  incomeTax: number,
  planningMode: SoliPlanningMode = 'individual',
  year: number = LATEST_SOLI_YEAR,
): SoliCalculationResult {
  const thresholds = getSoliThresholds(year)

  // Determine thresholds based on planning mode and tax year
  const freigrenze = planningMode === 'couple' ? thresholds.freigrenzeCouple : thresholds.freigrenzeIndividual

  const gleitzoneUpper =
    planningMode === 'couple' ? thresholds.gleitzoneUpperCouple : thresholds.gleitzoneUpperIndividual

  // Case 1: Below Freigrenze - No Soli (exemption)
  if (incomeTax <= freigrenze) {
    return calculateExemptionZoneSoli(incomeTax, freigrenze, gleitzoneUpper)
  }

  // Case 2: In Gleitzone - Reduced Soli with gradual phase-in
  if (incomeTax > freigrenze && incomeTax <= gleitzoneUpper) {
    return calculateGleitzoneSoli(incomeTax, freigrenze, gleitzoneUpper)
  }

  // Case 3: Above Gleitzone - Full 5.5% Soli on entire income tax
  return calculateFullSoli(incomeTax, freigrenze, gleitzoneUpper)
}

/**
 * Calculate cumulative Soli over multiple years
 *
 * Useful for tracking total Soli payments over the lifetime of a simulation
 *
 * @param yearlyIncomeTax - Array of income tax amounts for each year
 * @param planningMode - 'individual' or 'couple'
 * @param year - Tax year for thresholds. Defaults to latest known year.
 * @returns Array of SoliCalculationResult for each year
 *
 * @example
 * const incomeTaxes = [15000, 20000, 25000, 30000]
 * const results = calculateYearlySoli(incomeTaxes, 'individual')
 * // Returns array with Soli calculation for each year
 */
export function calculateYearlySoli(
  yearlyIncomeTax: number[],
  planningMode: SoliPlanningMode = 'individual',
  year: number = LATEST_SOLI_YEAR,
): SoliCalculationResult[] {
  return yearlyIncomeTax.map((incomeTax) => calculateSolidaritaetszuschlag(incomeTax, planningMode, year))
}

/**
 * Calculate total Soli saved due to 2021 reform over multiple years
 *
 * Compares Soli under current rules vs. pre-2021 rules (flat 5.5%)
 *
 * @param yearlyIncomeTax - Array of income tax amounts for each year
 * @param planningMode - 'individual' or 'couple'
 * @param year - Tax year for thresholds. Defaults to latest known year.
 * @returns Object with total Soli, total saved, and year-by-year breakdown
 *
 * @example
 * const incomeTaxes = [15000, 20000, 25000, 30000]
 * const savings = calculateSoliSavings(incomeTaxes, 'individual')
 * // Returns total Soli saved across all years
 */
export function calculateSoliSavings(
  yearlyIncomeTax: number[],
  planningMode: SoliPlanningMode = 'individual',
  year: number = LATEST_SOLI_YEAR,
): {
  totalSoli: number
  totalSoliWithoutReform: number
  totalSaved: number
  yearlyBreakdown: SoliCalculationResult[]
  averageEffectiveSoliRate: number
} {
  const yearlyBreakdown = calculateYearlySoli(yearlyIncomeTax, planningMode, year)

  const totalSoli = yearlyBreakdown.reduce((sum, result) => sum + result.soli, 0)
  const totalSoliWithoutReform = yearlyBreakdown.reduce(
    (sum, result) => sum + result.calculation.soliWithoutReform,
    0,
  )
  const totalSaved = totalSoliWithoutReform - totalSoli

  const totalIncomeTax = yearlyIncomeTax.reduce((sum, tax) => sum + tax, 0)
  const averageEffectiveSoliRate = totalIncomeTax > 0 ? totalSoli / totalIncomeTax : 0

  return {
    totalSoli,
    totalSoliWithoutReform,
    totalSaved,
    yearlyBreakdown,
    averageEffectiveSoliRate,
  }
}

/**
 * Get Freigrenze threshold for a specific planning mode and tax year
 *
 * @param planningMode - 'individual' or 'couple'
 * @param year - Tax year. Defaults to latest known year.
 * @returns Freigrenze in euros
 */
export function getSoliFreigrenze(
  planningMode: SoliPlanningMode = 'individual',
  year: number = LATEST_SOLI_YEAR,
): number {
  const thresholds = getSoliThresholds(year)
  return planningMode === 'couple' ? thresholds.freigrenzeCouple : thresholds.freigrenzeIndividual
}

/**
 * Get Gleitzone upper limit for a specific planning mode and tax year
 *
 * @param planningMode - 'individual' or 'couple'
 * @param year - Tax year. Defaults to latest known year.
 * @returns Gleitzone upper limit in euros
 */
export function getSoliGleitzoneUpper(
  planningMode: SoliPlanningMode = 'individual',
  year: number = LATEST_SOLI_YEAR,
): number {
  const thresholds = getSoliThresholds(year)
  return planningMode === 'couple' ? thresholds.gleitzoneUpperCouple : thresholds.gleitzoneUpperIndividual
}

/**
 * Determine if a taxpayer is affected by Soli reform (2021)
 * Returns true if the taxpayer benefits from Freigrenze or Gleitzone
 *
 * @param incomeTax - Income tax amount
 * @param planningMode - 'individual' or 'couple'
 * @param year - Tax year. Defaults to latest known year.
 * @returns true if taxpayer benefits from 2021 reform
 */
export function isAffectedBySoliReform(
  incomeTax: number,
  planningMode: SoliPlanningMode = 'individual',
  year: number = LATEST_SOLI_YEAR,
): boolean {
  const gleitzoneUpper = getSoliGleitzoneUpper(planningMode, year)
  return incomeTax <= gleitzoneUpper
}

/**
 * Calculate required income tax to reach Freigrenze
 * Useful for showing users how close they are to Soli exemption
 *
 * @param planningMode - 'individual' or 'couple'
 * @param year - Tax year. Defaults to latest known year.
 * @returns Income tax amount at Freigrenze
 */
export function getIncomeTaxForSoliExemption(
  planningMode: SoliPlanningMode = 'individual',
  year: number = LATEST_SOLI_YEAR,
): number {
  return getSoliFreigrenze(planningMode, year)
}

/**
 * Calculate the percentage of taxpayers affected by Soli
 * According to German Ministry of Finance, approximately 90% of taxpayers
 * are exempt or in reduced zone after 2021 reform
 *
 * @returns Percentage of taxpayers affected (paying full Soli)
 */
export function getPercentageAffectedByFullSoli(): number {
  return 10 // Approximately 10% pay full Soli after 2021 reform
}
