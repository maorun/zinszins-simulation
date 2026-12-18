/**
 * Progressionsvorbehalt (Progression Clause) Calculations
 *
 * The Progressionsvorbehalt is a German tax mechanism where certain tax-exempt income
 * (such as foreign income, unemployment benefits, parental allowance, etc.) affects
 * the tax rate applied to taxable income, even though the exempt income itself isn't taxed.
 *
 * The mechanism works as follows:
 * 1. Calculate the tax rate that would apply if both taxable and exempt income were taxable
 * 2. Apply this higher rate to the actual taxable income
 * 3. The result is higher taxes on the taxable income due to the progression effect
 *
 * This is particularly relevant for German taxpayers with foreign income, social benefits,
 * or other progression-relevant income sources.
 */

import { calculateIncomeTax as calculateTariffIncomeTax } from '@domain/income-tax-tariff'

export interface ProgressionsvorbehaltConfig {
  /**
   * Whether Progressionsvorbehalt calculation is enabled
   */
  enabled: boolean

  /**
   * Amount of progression-relevant income per year (in euros)
   * This includes tax-exempt income that affects the tax rate:
   * - Foreign income (e.g., from employment abroad)
   * - Unemployment benefits (Arbeitslosengeld I)
   * - Parental allowance (Elterngeld)
   * - Short-time work compensation (Kurzarbeitergeld)
   * - Insolvency compensation (Insolvenzgeld)
   */
  progressionRelevantIncomePerYear: Record<number, number>
}

export const DEFAULT_PROGRESSIONSVORBEHALT_CONFIG: ProgressionsvorbehaltConfig = {
  enabled: false,
  progressionRelevantIncomePerYear: {},
}

/**
 * German income tax according to § 32a EStG (exact tariff formula).
 * Delegates to the single tariff function in `income-tax-tariff.ts`.
 *
 * @param taxableIncome - The taxable income amount in euros
 * @param grundfreibetrag - Optional basic tax allowance. Without a value, the tariff value of the year applies.
 * @param year - Tax year. Without a value, the latest known tariff applies.
 * @returns The calculated income tax amount in euros
 */
export function calculateGermanIncomeTax(
  taxableIncome: number,
  grundfreibetrag?: number,
  year?: number,
): number {
  return calculateTariffIncomeTax(taxableIncome, year, grundfreibetrag)
}

/**
 * Calculate the effective tax rate using Progressionsvorbehalt
 *
 * @param taxableIncome - The actual taxable income (e.g., withdrawals from investments)
 * @param progressionRelevantIncome - Tax-exempt income that affects the tax rate
 * @param grundfreibetrag - The basic tax allowance (Grundfreibetrag)
 * @returns The effective tax rate as a decimal (0.0 - 1.0)
 */
export function calculateProgressionRate(
  taxableIncome: number,
  progressionRelevantIncome: number,
  grundfreibetrag?: number,
  year?: number,
): number {
  // If there's no progression-relevant income or no taxable income, return the normal rate
  if (progressionRelevantIncome <= 0 || taxableIncome <= 0) {
    if (taxableIncome <= 0) return 0
    const normalTax = calculateGermanIncomeTax(taxableIncome, grundfreibetrag, year)
    return normalTax / taxableIncome
  }

  // Total income (taxable + progression-relevant)
  const totalIncome = taxableIncome + progressionRelevantIncome

  // The correct Progressionsvorbehalt formula (besonderer Steuersatz):
  // Tax = Tax(taxable + progression) - Tax(progression)
  // This ensures progression income pushes taxable income into higher brackets
  // without taxing the progression income itself
  
  // Calculate tax on total income (hypothetically, as if all were taxable)
  const taxOnTotalIncome = calculateGermanIncomeTax(totalIncome, grundfreibetrag, year)
  
  // Calculate tax on just the progression-relevant income (hypothetically)
  const taxOnProgressionIncome = calculateGermanIncomeTax(progressionRelevantIncome, grundfreibetrag, year)
  
  // The effective tax for the taxable income is the difference
  const effectiveTaxForTaxableIncome = Math.max(0, taxOnTotalIncome - taxOnProgressionIncome)
  
  // Calculate the rate
  const effectiveRate = taxableIncome > 0 ? effectiveTaxForTaxableIncome / taxableIncome : 0

  return Math.max(0, effectiveRate)
}

/**
 * Calculate income tax with Progressionsvorbehalt
 *
 * @param taxableIncome - The actual taxable income (e.g., withdrawals from investments)
 * @param progressionRelevantIncome - Tax-exempt income that affects the tax rate
 * @param grundfreibetrag - The basic tax allowance (Grundfreibetrag)
 * @param kirchensteuerAktiv - Whether Kirchensteuer is active
 * @param kirchensteuersatz - Kirchensteuer rate (typically 8% or 9%)
 * @returns The calculated income tax amount in euros
 */
export function calculateIncomeTaxWithProgressionsvorbehalt(
  taxableIncome: number,
  progressionRelevantIncome: number,
  grundfreibetrag?: number,
  kirchensteuerAktiv = false,
  kirchensteuersatz = 9,
  year?: number,
): number {
  if (taxableIncome <= 0) {
    return 0
  }

  // Calculate the effective tax rate using progression
  const effectiveRate = calculateProgressionRate(
    taxableIncome,
    progressionRelevantIncome,
    grundfreibetrag,
    year,
  )

  // Apply the effective rate to the taxable income
  // Important: Grundfreibetrag is already considered in the rate calculation
  const baseIncomeTax = taxableIncome * effectiveRate

  // Calculate Kirchensteuer as percentage of income tax
  const kirchensteuer = kirchensteuerAktiv ? baseIncomeTax * (kirchensteuersatz / 100) : 0

  return baseIncomeTax + kirchensteuer
}

/**
 * Get progression-relevant income for a specific year
 *
 * @param year - The year to get the income for
 * @param config - The Progressionsvorbehalt configuration
 * @returns The progression-relevant income for the year, or 0 if not configured
 */
export function getProgressionRelevantIncomeForYear(year: number, config: ProgressionsvorbehaltConfig): number {
  if (!config.enabled) {
    return 0
  }

  return config.progressionRelevantIncomePerYear[year] || 0
}
