import { calculateIncomeTax, getIncomeTaxTariff } from '@domain/income-tax-tariff'
import type { BasiszinsConfiguration } from '@domain/types/basiszins'
import {
  GRUNDFREIBETRAG_2024_INITIAL,
  LATEST_TAX_YEAR,
  OFFICIAL_BASISZINSEN,
  getGrundfreibetragForYear,
} from '@domain/tax-years'

// German tax constants (as of 2024)
export const GERMAN_TAX_CONSTANTS = {
  // Grundfreibetrag (Basic Tax Allowance) - per person
  GRUNDFREIBETRAG_2024: GRUNDFREIBETRAG_2024_INITIAL, // €11,604 per person in 2024

  // Calculated values for different planning modes
  get GRUNDFREIBETRAG_INDIVIDUAL() {
    return this.GRUNDFREIBETRAG_2024
  },
  get GRUNDFREIBETRAG_COUPLE() {
    return this.GRUNDFREIBETRAG_2024 * 2
  }, // €23,208 for couples

  /**
   * Vorabpauschale percentage factor (70%)
   * 
   * This is the percentage of theoretical base interest gains used to calculate
   * the Vorabpauschale (advance lump-sum taxation) for German investment funds.
   * 
   * German regulation stipulates that only 70% of the theoretical gains at the
   * base interest rate (Basiszins) should be subject to advance taxation.
   * This reflects the principle that not all gains should be taxed upfront.
   * 
   * Formula: Basisertrag = Startwert × Basiszins × VORABPAUSCHALE_PERCENTAGE
   * 
   * @see https://www.bundesfinanzministerium.de/ for official regulation details
   */
  VORABPAUSCHALE_PERCENTAGE: 0.7,
} as const

/**
 * Get the Grundfreibetrag amount of a tax year based on planning mode
 * @param planningMode - 'individual' or 'couple'
 * @param year - Tax year. Defaults to the latest tax year with complete data.
 * @returns The Grundfreibetrag amount in euros
 */
export function getGrundfreibetragForPlanningMode(
  planningMode: 'individual' | 'couple',
  year: number = LATEST_TAX_YEAR,
): number {
  const persons = planningMode === 'couple' ? 2 : 1
  return getGrundfreibetragForYear(year) * persons
}

/**
 * Check if a given amount is a standard Grundfreibetrag value: a legacy default or a value that the app
 * recommends for the latest tax year. A value of another tax year is a deliberate user input.
 * Used to determine whether to auto-update user values when planning mode changes
 * @param amount - The amount to check
 * @returns true if the amount matches a standard Grundfreibetrag value
 */
export function isStandardGrundfreibetragValue(amount: number): boolean {
  return (
    LEGACY_DEFAULT_GRUNDFREIBETRAG_VALUES.includes(amount) ||
    amount === getGrundfreibetragForPlanningMode('individual') ||
    amount === getGrundfreibetragForPlanningMode('couple')
  )
}

/**
 * Stored Grundfreibetrag values of the time before the official mode existed.
 * The values 11,604 € (2024, one person) and 23,208 € (2024, couple) were defaults, not user input.
 */
const LEGACY_DEFAULT_GRUNDFREIBETRAG_VALUES: readonly number[] = [
  GRUNDFREIBETRAG_2024_INITIAL,
  GRUNDFREIBETRAG_2024_INITIAL * 2,
]

/**
 * Decide the Grundfreibetrag mode for stored data without an explicit mode.
 * A missing or legacy default value gives the official mode. A different number was a user input
 * and stays a manual value.
 * @returns true for the manual mode, false for the official mode
 */
export function inferGrundfreibetragManuell(storedBetrag: unknown): boolean {
  return typeof storedBetrag === 'number' && !LEGACY_DEFAULT_GRUNDFREIBETRAG_VALUES.includes(storedBetrag)
}

/**
 * Resolve the Grundfreibetrag mode of stored or imported data.
 * An explicit boolean wins. Any other value (missing, string, null) falls back to the inference.
 * @returns true for the manual mode, false for the official mode
 */
export function resolveGrundfreibetragManuell(storedManuell: unknown, storedBetrag: unknown): boolean {
  return typeof storedManuell === 'boolean' ? storedManuell : inferGrundfreibetragManuell(storedBetrag)
}

/**
 * Official German Basiszins values come from the single table in `basiszins-table.ts`.
 * @see BasiszinsConfiguration for dynamic rate configuration
 * @see getBasiszinsForYear for rate retrieval with fallback logic
 */
const basiszinsen: { readonly [year: number]: number } = OFFICIAL_BASISZINSEN

/**
 * Get the Basiszins (base interest rate) for a specific year with intelligent fallback logic.
 * 
 * This function retrieves the official German base interest rate used for Vorabpauschale calculations.
 * It implements a multi-tier fallback strategy to ensure a rate is always available:
 * 
 * 1. **Dynamic Configuration**: First checks the provided BasiszinsConfiguration (from Bundesbank API)
 * 2. **Historical Data**: Falls back to hardcoded historical rates
 * 3. **Latest Available**: Uses the most recent rate from either source
 * 4. **Ultimate Fallback**: Returns the latest official rate
 * 
 * @param year - The year to get the basiszins for
 * @param basiszinsConfig - Optional configurable basiszins configuration from Deutsche Bundesbank API
 * @returns The base interest rate as a decimal (e.g., 0.0229 for 2.29%)
 * 
 * @example
 * ```typescript
 * // With dynamic configuration
 * const rate = getBasiszinsForYear(2024, bundesbankConfig) // Returns configured rate
 * 
 * // Using historical fallback
 * const rate = getBasiszinsForYear(2024) // Returns 0.0229 (2.29%)
 * 
 * // Future year with fallback
 * const rate = getBasiszinsForYear(2030, bundesbankConfig) // Returns latest available rate
 * ```
 */
export function getBasiszinsForYear(year: number, basiszinsConfig?: BasiszinsConfiguration): number {
  // First, try to use the configurable basiszins if provided
  if (basiszinsConfig && basiszinsConfig[year]) {
    return basiszinsConfig[year].rate
  }

  // Fallback to hardcoded historical data
  if (basiszinsen[year] !== undefined) {
    return basiszinsen[year]
  }

  // If using configurable basiszins, find the most recent rate
  if (basiszinsConfig) {
    const availableYears = Object.keys(basiszinsConfig)
      .map(Number)
      .sort((a, b) => b - a)
    if (availableYears.length > 0) {
      const latestYear = availableYears[0]
      return basiszinsConfig[latestYear].rate
    }
  }

  // Final fallback to the latest available year from hardcoded data
  const availableYears = Object.keys(basiszinsen)
    .map(Number)
    .sort((a, b) => b - a)
  const latestYear = availableYears[0]

  return basiszinsen[latestYear]
}

/**
 * Calculates the Vorabpauschale amount for a given period.
 * The Vorabpauschale is the basis for taxation on unrealized gains in German investment funds.
 * It is capped by the actual gains of the fund.
 *
 * @param startwert - The value of the investment at the beginning of the period.
 * @param endwert - The value of the investment at the end of the period.
 * @param basiszins - The base interest rate for the year.
 * @param anteilImJahr - The fraction of the year the investment was held (e.g., 12 for a full year).
 * @returns The calculated Vorabpauschale amount (pre-tax).
 */
export function calculateVorabpauschale(
  startwert: number,
  endwert: number,
  basiszins: number,
  anteilImJahr = 12,
): number {
  const jahresgewinn = endwert - startwert

  // The Basisertrag is 70% of the gain the investment would have made at the base interest rate.
  // German regulation: Basisertrag = Startwert × Basiszins × 70%
  // The 70% factor reflects that only a portion of theoretical gains should be taxed upfront
  let basisertrag = startwert * basiszins * GERMAN_TAX_CONSTANTS.VORABPAUSCHALE_PERCENTAGE
  basisertrag = (anteilImJahr / 12) * basisertrag

  // The Vorabpauschale is the lesser of the Basisertrag and the actual gain. It cannot be negative.
  // This ensures investors are never taxed more than their actual gains
  const vorabpauschale = Math.max(0, Math.min(basisertrag, jahresgewinn))

  return vorabpauschale
}

/**
 * Calculates detailed Vorabpauschale breakdown for transparency.
 * Provides step-by-step calculation details for user understanding.
 *
 * @param startwert - The value of the investment at the beginning of the period.
 * @param endwert - The value of the investment at the end of the period.
 * @param basiszins - The base interest rate for the year.
 * @param anteilImJahr - The fraction of the year the investment was held (e.g., 12 for a full year).
 * @param steuerlast - The capital gains tax rate (e.g., 0.26375).
 * @param teilFreistellungsquote - The partial exemption quote for the fund type (e.g., 0.3 for equity funds).
 * @returns Detailed breakdown of the Vorabpauschale calculation.
 */
export function calculateVorabpauschaleDetailed(
  startwert: number,
  endwert: number,
  basiszins: number,
  anteilImJahr = 12,
  steuerlast: number,
  teilFreistellungsquote: number,
): {
  basiszins: number
  basisertrag: number
  vorabpauschaleAmount: number
  steuerVorFreibetrag: number
  jahresgewinn: number
  anteilImJahr: number
} {
  const jahresgewinn = endwert - startwert

  // Step 1: Calculate Basisertrag - 70% of theoretical gain at base interest rate
  let basisertrag = startwert * basiszins * GERMAN_TAX_CONSTANTS.VORABPAUSCHALE_PERCENTAGE
  basisertrag = (anteilImJahr / 12) * basisertrag

  // Step 2: Vorabpauschale is minimum of Basisertrag and actual gain, cannot be negative
  const vorabpauschaleAmount = Math.max(0, Math.min(basisertrag, jahresgewinn))

  // Step 3: Calculate tax on Vorabpauschale before allowance deduction
  const steuerVorFreibetrag = calculateSteuerOnVorabpauschale(vorabpauschaleAmount, steuerlast, teilFreistellungsquote)

  return {
    basiszins,
    basisertrag,
    vorabpauschaleAmount,
    steuerVorFreibetrag,
    jahresgewinn,
    anteilImJahr,
  }
}

/**
 * Calculates the tax due on a given Vorabpauschale amount.
 * 
 * German tax law provides a partial tax exemption (Teilfreistellungsquote) for certain fund types:
 * - Equity funds (Aktienfonds): 30% exemption
 * - Mixed funds (Mischfonds): 15% exemption
 * - Real estate funds (Immobilienfonds): 60-80% exemption
 * 
 * The effective tax rate is: Kapitalertragsteuer × (1 - Teilfreistellungsquote)
 * Example: 26.375% tax × (1 - 0.30) = 18.4625% effective tax for equity funds
 *
 * @param vorabpauschale - The Vorabpauschale amount.
 * @param steuerlast - The capital gains tax rate (e.g., 0.26375).
 * @param teilFreistellungsquote - The partial exemption quote for the fund type (e.g., 0.3 for equity funds).
 * @returns The calculated tax amount.
 */
export function calculateSteuerOnVorabpauschale(
  vorabpauschale: number,
  steuerlast: number,
  teilFreistellungsquote: number,
): number {
  if (vorabpauschale <= 0) {
    return 0
  }
  return vorabpauschale * steuerlast * (1 - teilFreistellungsquote)
}

/**
 * Calculate personal income tax including Kirchensteuer if active
 * Can use either a flat tax rate or progressive tax brackets
 */
function calculatePersonalIncomeTax(
  vorabpauschale: number,
  personalTaxRate: number | undefined,
  teilfreistellungsquote: number,
  availableGrundfreibetrag: number,
  kirchensteuerAktiv: boolean,
  kirchensteuersatz: number,
  useProgressiveTax: boolean,
  year?: number,
): { personalTaxAmount: number; usedGrundfreibetrag: number; effectiveRate?: number } {
  if (useProgressiveTax) {
    // Use progressive tax calculation
    const progressiveResult = calculateProgressiveTaxOnVorabpauschale(
      vorabpauschale,
      teilfreistellungsquote,
      availableGrundfreibetrag,
      0, // alreadyUsedGrundfreibetrag is 0 because availableGrundfreibetrag already accounts for it
      kirchensteuerAktiv,
      kirchensteuersatz,
      year,
    )

    return {
      personalTaxAmount: progressiveResult.totalTax,
      usedGrundfreibetrag: progressiveResult.usedGrundfreibetrag,
      effectiveRate: progressiveResult.effectiveRate,
    }
  } else {
    // Use simple flat rate calculation (backward compatible)
    // personalTaxRate must be defined when not using progressive tax
    if (personalTaxRate === undefined) {
      throw new Error('personalTaxRate is required when useProgressiveTax is false')
    }
    const taxableIncome = Math.max(0, vorabpauschale * (1 - teilfreistellungsquote) - availableGrundfreibetrag)
    const basePersonalTax = taxableIncome * personalTaxRate
    const kirchensteuer = kirchensteuerAktiv ? basePersonalTax * (kirchensteuersatz / 100) : 0
    const personalTaxAmount = basePersonalTax + kirchensteuer
    const usedGrundfreibetrag = Math.min(availableGrundfreibetrag, vorabpauschale * (1 - teilfreistellungsquote))

    return { personalTaxAmount, usedGrundfreibetrag }
  }
}

/**
 * Build tax system text description
 */
function buildTaxSystemText(
  useProgressiveTax: boolean,
  personalTaxRate: number | undefined,
  kirchensteuerAktiv: boolean,
  kirchensteuersatz: number,
): string {
  if (useProgressiveTax) {
    return 'Progressiver Tarif'
  }
  
  const kirchensteuerText = kirchensteuerAktiv ? ` (inkl. ${kirchensteuersatz}% Kirchensteuer)` : ''
  
  if (personalTaxRate !== undefined) {
    return `Persönlicher Steuersatz (${(personalTaxRate * 100).toFixed(2)}%${kirchensteuerText})`
  }
  
  return 'Persönlicher Steuersatz'
}

/**
 * Add effective rate info to explanation if applicable
 */
function addEffectiveRateInfo(
  explanation: string,
  useProgressiveTax: boolean,
  effectiveRate: number | undefined,
): string {
  if (useProgressiveTax && effectiveRate !== undefined) {
    return `${explanation} - Effektiver Steuersatz: ${(effectiveRate * 100).toFixed(2)}%`
  }
  return explanation
}

interface DetermineFavorableTaxOptionParams {
  personalTaxAmount: number
  abgeltungssteuerAmount: number
  vorabpauschale: number
  teilfreistellungsquote: number
  abgeltungssteuer: number
  personalTaxRate: number | undefined
  kirchensteuerAktiv: boolean
  kirchensteuersatz: number
  useProgressiveTax: boolean
  effectiveRate?: number
}

/**
 * Determine which tax option is more favorable and create explanation
 */
function determineFavorableTaxOption(params: DetermineFavorableTaxOptionParams): {
  isFavorable: 'abgeltungssteuer' | 'personal' | 'equal'
  usedTaxRate: number
  explanation: string
} {
  const {
    personalTaxAmount,
    abgeltungssteuerAmount,
    vorabpauschale,
    teilfreistellungsquote,
    abgeltungssteuer,
    personalTaxRate,
    kirchensteuerAktiv,
    kirchensteuersatz,
    useProgressiveTax,
    effectiveRate,
  } = params
  const taxSystemText = buildTaxSystemText(
    useProgressiveTax,
    personalTaxRate,
    kirchensteuerAktiv,
    kirchensteuersatz,
  )

  if (personalTaxAmount < abgeltungssteuerAmount) {
    // Avoid division by zero
    const usedTaxRate = personalTaxAmount / Math.max(vorabpauschale * (1 - teilfreistellungsquote), 0.01)
    const baseExplanation = `${taxSystemText} ist günstiger als Abgeltungssteuer (${(abgeltungssteuer * 100).toFixed(2)}%)`
    const explanation = addEffectiveRateInfo(baseExplanation, useProgressiveTax, effectiveRate)
    
    return { isFavorable: 'personal', usedTaxRate, explanation }
  }

  if (personalTaxAmount > abgeltungssteuerAmount) {
    const baseExplanation = `Abgeltungssteuer (${(abgeltungssteuer * 100).toFixed(2)}%) ist günstiger als ${taxSystemText}`
    const explanation = addEffectiveRateInfo(baseExplanation, useProgressiveTax, effectiveRate)
    
    return { isFavorable: 'abgeltungssteuer', usedTaxRate: abgeltungssteuer, explanation }
  }

  const explanation = `Abgeltungssteuer und ${taxSystemText} führen zum gleichen Ergebnis (${(abgeltungssteuer * 100).toFixed(2)}%)`
  return { isFavorable: 'equal', usedTaxRate: abgeltungssteuer, explanation }
}

/**
 * Create empty result when Vorabpauschale is zero or negative
 */
function createEmptyGuenstigerPruefungResult(
  abgeltungssteuer: number,
  grundfreibetrag: number,
  alreadyUsedGrundfreibetrag: number,
): GuenstigerPruefungResult {
  return {
    abgeltungssteuerAmount: 0,
    personalTaxAmount: 0,
    usedTaxRate: abgeltungssteuer,
    isFavorable: 'equal',
    availableGrundfreibetrag: Math.max(0, grundfreibetrag - alreadyUsedGrundfreibetrag),
    usedGrundfreibetrag: 0,
    explanation: 'Keine Vorabpauschale - keine Steuer fällig',
  }
}

/**
 * Validate inputs for Günstigerprüfung
 * Throws error if validation fails
 */
function validateGuenstigerPruefungInputs(
  vorabpauschale: number,
  useProgressiveTax: boolean,
  personalTaxRate: number | undefined,
): void {
  if (vorabpauschale > 0 && !useProgressiveTax && personalTaxRate === undefined) {
    throw new Error('personalTaxRate is required when useProgressiveTax is false')
  }
}

/**
 * Result type for Günstigerprüfung (tax optimization check)
 */
export interface GuenstigerPruefungResult {
  abgeltungssteuerAmount: number
  personalTaxAmount: number
  usedTaxRate: number
  isFavorable: 'abgeltungssteuer' | 'personal' | 'equal'
  availableGrundfreibetrag: number
  usedGrundfreibetrag: number
  explanation: string
}

/**
 * German progressive income tax brackets for 2024
 * Based on the German income tax formula (Einkommensteuergesetz - EStG)
 */
export interface TaxBracket {
  /** Lower bound of taxable income (inclusive) */
  from: number
  /** Upper bound of taxable income (exclusive, undefined for the last bracket) */
  to?: number
  /** Base tax amount for incomes at the lower bound */
  baseTax: number
  /** Marginal tax rate for this bracket (as decimal, e.g., 0.14 for 14%) */
  marginalRate: number
  /** Coefficient for quadratic formula (only for zones 2 and 3) */
  y?: number
  /** Linear coefficient for quadratic formula (only for zones 2 and 3) */
  linearCoefficient?: number
}

/**
 * Result of progressive tax calculation
 */
export interface ProgressiveTaxResult {
  /** Total tax amount calculated */
  totalTax: number
  /** Effective tax rate (totalTax / taxableIncome) */
  effectiveRate: number
  /** Marginal tax rate at the highest income level */
  marginalRate: number
  /** Amount of Grundfreibetrag used */
  usedGrundfreibetrag: number
  /** Breakdown by tax bracket */
  bracketBreakdown: Array<{
    bracket: TaxBracket
    taxableAmount: number
    taxAmount: number
  }>
}

type ZoneTaxResult = {
  totalTax: number
  marginalRate: number
  bracketBreakdown: ProgressiveTaxResult['bracketBreakdown']
}

/**
 * Build the tax bracket description of a zone from the tariff of the year.
 */
function buildBracket(zoneIndex: number, tariff: ReturnType<typeof getIncomeTaxTariff>): TaxBracket {
  const limits = [0, tariff.grundfreibetrag, tariff.zone2Limit, tariff.zone3Limit, tariff.zone4Limit]
  const rates = [0, 0.14, 0.2397, 0.42, 0.45]
  return {
    from: zoneIndex === 0 ? 0 : limits[zoneIndex] + 1,
    to: zoneIndex === 4 ? undefined : limits[zoneIndex + 1],
    baseTax: 0,
    marginalRate: rates[zoneIndex],
  }
}

/**
 * Determine which tax zone applies and calculate the tax with the exact § 32a EStG formula
 * of the given tax year. The tariff function lives in `income-tax-tariff.ts`.
 * The income is rounded down to full euros once. Zone lookup and tax use the same value.
 */
function calculateTaxByZone(incomeAfterOffset: number, year?: number): ZoneTaxResult {
  const tariff = getIncomeTaxTariff(year)
  const flooredIncome = Math.floor(incomeAfterOffset)
  const totalTax = calculateIncomeTax(flooredIncome, year)

  const zones = [
    { upper: tariff.grundfreibetrag, lower: 0 },
    { upper: tariff.zone2Limit, lower: tariff.grundfreibetrag },
    { upper: tariff.zone3Limit, lower: tariff.zone2Limit },
    { upper: tariff.zone4Limit, lower: tariff.zone3Limit },
    { upper: Infinity, lower: tariff.zone4Limit },
  ]
  const zoneIndex = zones.findIndex((zone) => flooredIncome <= zone.upper)
  const zone = zones[zoneIndex]
  const bracket = buildBracket(zoneIndex, tariff)

  return {
    totalTax,
    marginalRate: bracket.marginalRate,
    bracketBreakdown: [
      {
        bracket,
        taxableAmount: zoneIndex === 0 ? flooredIncome : flooredIncome - zone.lower,
        taxAmount: totalTax,
      },
    ],
  }
}

/**
 * Calculate German progressive income tax based on official tax brackets.
 * Uses the official German tax formula (Einkommensteuergesetz - EStG §32a)
 * for zones 2 and 3 which have progressive rates.
 *
 * The zone limits and coefficients depend on the tax year. See `income-tax-tariff.ts`.
 * Without a year, the latest known tariff applies.
 *
 * NOTE: The `grundfreibetrag` parameter is used when capital gains are being taxed
 * with progressive tax instead of Abgeltungssteuer (via Günstigerprüfung).
 * In this case, the Grundfreibetrag can be used to offset capital gains.
 * 
 * Important distinction:
 * - The built-in Grundfreibetrag (Zone 1: 0-11,604€) applies to ALL income types
 * - The `grundfreibetrag` parameter is an ADDITIONAL offset specifically for capital gains
 * - This allows retirees with only investment income to use their Grundfreibetrag twice:
 *   once as the tax-free Zone 1 (built into brackets), and once as offset for Sparerpauschbetrag
 *
 * @param taxableIncome - The taxable income (zu versteuerndes Einkommen)
 * @param grundfreibetrag - Additional tax-free allowance (for capital gains offset)
 * @param alreadyUsedGrundfreibetrag - Amount of Grundfreibetrag already used
 * @param year - Tax year. Without a value, the latest known tariff applies.
 * @returns Detailed progressive tax calculation result
 *
 * @example
 * // Calculate tax for 30,000€ taxable income
 * const result = calculateProgressiveTax(30000)
 * // result.totalTax will be approximately 4,446€
 * // result.effectiveRate will be approximately 14.8%
 */
export function calculateProgressiveTax(
  taxableIncome: number,
  grundfreibetrag = 0,
  alreadyUsedGrundfreibetrag = 0,
  year?: number,
): ProgressiveTaxResult {
  // Calculate available Grundfreibetrag (for capital gains offset)
  const availableGrundfreibetrag = Math.max(0, grundfreibetrag - alreadyUsedGrundfreibetrag)
  const usedGrundfreibetrag = Math.min(availableGrundfreibetrag, taxableIncome)

  // Apply additional Grundfreibetrag offset (for capital gains)
  const incomeAfterOffset = Math.max(0, taxableIncome - usedGrundfreibetrag)

  if (incomeAfterOffset === 0) {
    return {
      totalTax: 0,
      effectiveRate: 0,
      marginalRate: 0,
      usedGrundfreibetrag,
      bracketBreakdown: [],
    }
  }

  // Determine which tax zone applies and calculate accordingly
  const taxResult = calculateTaxByZone(incomeAfterOffset, year)
  const effectiveRate = incomeAfterOffset > 0 ? taxResult.totalTax / incomeAfterOffset : 0

  return {
    totalTax: taxResult.totalTax,
    effectiveRate,
    marginalRate: taxResult.marginalRate,
    usedGrundfreibetrag,
    bracketBreakdown: taxResult.bracketBreakdown,
  }
}

/**
 * Calculate progressive income tax on Vorabpauschale (investment income)
 * This applies the progressive tax calculation to capital gains after
 * applying the Teilfreistellung (partial exemption).
 *
 * @param vorabpauschale - The Vorabpauschale amount subject to taxation
 * @param teilfreistellungsquote - The partial exemption quote (e.g., 0.3 for equity funds)
 * @param grundfreibetrag - Additional tax-free allowance (for capital gains offset), default 0
 * @param alreadyUsedGrundfreibetrag - Amount of Grundfreibetrag already used
 * @param kirchensteuerAktiv - Whether church tax (Kirchensteuer) is active
 * @param kirchensteuersatz - Church tax rate (8% or 9%)
 * @param year - Tax year. Without a value, the latest known tariff applies.
 * @returns Progressive tax result with Kirchensteuer if applicable
 */
export function calculateProgressiveTaxOnVorabpauschale(
  vorabpauschale: number,
  teilfreistellungsquote: number,
  grundfreibetrag = 0,
  alreadyUsedGrundfreibetrag = 0,
  kirchensteuerAktiv = false,
  kirchensteuersatz = 9,
  year?: number,
): ProgressiveTaxResult & { kirchensteuer: number } {
  // Calculate taxable income after Teilfreistellung
  const taxableCapitalGain = vorabpauschale * (1 - teilfreistellungsquote)

  // Calculate progressive tax
  const result = calculateProgressiveTax(
    taxableCapitalGain,
    grundfreibetrag,
    alreadyUsedGrundfreibetrag,
    year,
  )

  // Add Kirchensteuer if active
  const kirchensteuer = kirchensteuerAktiv ? result.totalTax * (kirchensteuersatz / 100) : 0
  const totalTaxWithKirchensteuer = result.totalTax + kirchensteuer

  return {
    ...result,
    totalTax: totalTaxWithKirchensteuer,
    kirchensteuer,
  }
}

/**
 * Performs Günstigerprüfung (tax optimization check) to determine whether
 * Abgeltungssteuer (capital gains tax) or personal income tax is more favorable.
 * 
 * Günstigerprüfung is a German tax regulation that allows taxpayers to choose
 * the more favorable tax treatment for capital gains:
 * 
 * 1. **Abgeltungssteuer (default)**: Flat 26.375% (including Solidaritätszuschlag)
 * 2. **Personal Income Tax**: Progressive rates from 0% to 45%
 * 
 * **When is Günstigerprüfung beneficial?**
 * - Retirees with low total income (below or near Grundfreibetrag)
 * - Taxpayers with personal income tax rate below 26.375%
 * - Situations where Grundfreibetrag can offset capital gains
 * 
 * **Tax calculation includes:**
 * - Teilfreistellungsquote (partial exemption for fund types)
 * - Grundfreibetrag (basic tax allowance - can be used for capital gains)
 * - Kirchensteuer (church tax - if applicable)
 * - Progressive tax brackets (if useProgressiveTax is true)
 *
 * @param vorabpauschale - The Vorabpauschale amount subject to taxation
 * @param abgeltungssteuer - The standard capital gains tax rate (e.g., 0.26375 = 26.375%)
 * @param personalTaxRate - The personal income tax rate (e.g., 0.25 = 25%) - required only if useProgressiveTax is false
 * @param teilfreistellungsquote - The partial exemption quote for the fund type (e.g., 0.3 for equity funds)
 * @param grundfreibetrag - The annual tax-free allowance for personal income tax
 * @param alreadyUsedGrundfreibetrag - Amount of Grundfreibetrag already used in the year
 * @param kirchensteuerAktiv - Whether church tax is active
 * @param kirchensteuersatz - Church tax rate (8% or 9%)
 * @param useProgressiveTax - If true, uses progressive tax brackets instead of flat personalTaxRate
 * @param year - Tax year of the progressive tariff. Without a value, the latest known tariff applies.
 * @returns Object with calculated tax amounts and recommendation
 */
export interface GuenstigerPruefungOptions {
  grundfreibetrag?: number
  alreadyUsedGrundfreibetrag?: number
  kirchensteuerAktiv?: boolean
  kirchensteuersatz?: number
  useProgressiveTax?: boolean
  year?: number
}

export function performGuenstigerPruefung(
  vorabpauschale: number,
  abgeltungssteuer: number,
  personalTaxRate: number | undefined,
  teilfreistellungsquote: number,
  {
    grundfreibetrag = 0,
    alreadyUsedGrundfreibetrag = 0,
    kirchensteuerAktiv = false,
    kirchensteuersatz = 9,
    useProgressiveTax = false,
    year,
  }: GuenstigerPruefungOptions = {},
): GuenstigerPruefungResult {
  if (vorabpauschale <= 0) {
    return createEmptyGuenstigerPruefungResult(abgeltungssteuer, grundfreibetrag, alreadyUsedGrundfreibetrag)
  }
  validateGuenstigerPruefungInputs(vorabpauschale, useProgressiveTax, personalTaxRate)
  const abgeltungssteuerAmount = calculateSteuerOnVorabpauschale(vorabpauschale, abgeltungssteuer, teilfreistellungsquote)
  const availableGrundfreibetrag = Math.max(0, grundfreibetrag - alreadyUsedGrundfreibetrag)
  const { personalTaxAmount, usedGrundfreibetrag, effectiveRate } = calculatePersonalIncomeTax(
    vorabpauschale, personalTaxRate, teilfreistellungsquote, availableGrundfreibetrag,
    kirchensteuerAktiv, kirchensteuersatz, useProgressiveTax, year,
  )
  const { isFavorable, usedTaxRate, explanation } = determineFavorableTaxOption({
    personalTaxAmount,
    abgeltungssteuerAmount,
    vorabpauschale,
    teilfreistellungsquote,
    abgeltungssteuer,
    personalTaxRate,
    kirchensteuerAktiv,
    kirchensteuersatz,
    useProgressiveTax,
    effectiveRate,
  })
  return {
    abgeltungssteuerAmount,
    personalTaxAmount,
    usedTaxRate,
    isFavorable,
    availableGrundfreibetrag: Math.max(0, grundfreibetrag - alreadyUsedGrundfreibetrag),
    usedGrundfreibetrag,
    explanation,
  }
}
