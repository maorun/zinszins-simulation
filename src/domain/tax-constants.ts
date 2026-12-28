/**
 * Centralized German tax constants (pure domain data, all amounts in euros)
 */

/**
 * Sparerpauschbetrag (Capital Gains Tax Allowance) constants for 2024
 *
 * The Sparerpauschbetrag is the annual tax-free allowance for investment income
 * (dividends, interest, capital gains) in Germany.
 *
 * As of 2024, each individual has an allowance of 2,000€ per year.
 */
export const FREIBETRAG_CONSTANTS = {
  /**
   * Individual Sparerpauschbetrag (per person)
   * @since 2024 (previously 1,000€ before 2023)
   */
  INDIVIDUAL: 2000,

  /**
   * Couple Sparerpauschbetrag (combined for married couples filing jointly)
   * This is exactly double the individual amount
   */
  COUPLE: 4000,

  /**
   * Legacy individual amount (before 2023 tax reform)
   * Kept for historical calculations and backwards compatibility
   * @deprecated Use INDIVIDUAL for current calculations
   */
  LEGACY_INDIVIDUAL: 1000,

  /**
   * Legacy couple amount (before 2023 tax reform)
   * @deprecated Use COUPLE for current calculations
   */
  LEGACY_COUPLE: 2000,
} as const

/**
 * Private sales (§ 23 EStG) constants, used for crypto assets.
 *
 * § 23 Abs. 1 Satz 1 Nr. 2 EStG: A sale is taxable when the holding period is one year or less.
 * § 23 Abs. 3 Satz 5 EStG: Freigrenze (not an allowance). When the total gain of the calendar
 * year reaches the limit, the full gain is taxable.
 */
export const PRIVATE_SALE_CONSTANTS = {
  /** Holding period in years. A sale after more than this period is tax-free. */
  HOLDING_PERIOD_YEARS: 1,

  /** Freigrenze for tax years up to and including 2023 */
  FREIGRENZE_UNTIL_2023: 600,

  /** Freigrenze for tax years 2024 and later (Jahressteuergesetz 2022) */
  FREIGRENZE_FROM_2024: 1000,

  /** Last tax year with the old Freigrenze */
  LAST_YEAR_OLD_FREIGRENZE: 2023,
} as const

/**
 * Werbungskosten-Pauschbetrag for pension income (§ 9a Satz 1 Nr. 3 EStG).
 *
 * Granted once per person and calendar year across all taxable pension payments
 * (e.g. statutory pension, EM-Rente, Betriebsrente), capped at the taxable pension amount.
 */
export const PENSION_WERBUNGSKOSTEN_PAUSCHBETRAG = 102

/**
 * Donation deduction (§ 10b Abs. 1 EStG) constants.
 *
 * Donations to tax-privileged charitable purposes (steuerbegünstigte Zwecke)
 * are deductible as Sonderausgaben up to 20% of the Gesamtbetrag der Einkünfte (GdE).
 * Excess amounts are carried forward indefinitely (Spendenvortrag, § 10b Abs. 1 Satz 9 EStG).
 */
export const DONATION_CONSTANTS = {
  /** Maximum deductible share of Gesamtbetrag der Einkünfte (§ 10b Abs. 1 Satz 1 Nr. 1 EStG) */
  MAX_INCOME_DEDUCTION_RATE: 0.2,
} as const

/**
 * Default German tax rates
 * These are commonly used defaults, but should be configurable in the application
 */
export const DEFAULT_TAX_RATES = {
  /**
   * Default Kapitalertragsteuer (capital gains tax) including solidarity surcharge
   * 25% + 5.5% solidarity surcharge = 26.375%
   */
  KAPITALERTRAGSTEUER: 0.26375,

  /**
   * Default Kapitalertragsteuer as percentage (for UI display and percentage-based calculations)
   * 26.375%
   */
  KAPITALERTRAGSTEUER_PERCENT: 26.375,

  /**
   * Default Teilfreistellungsquote (partial exemption) for equity funds
   * 30% for stock funds (Aktienfonds)
   */
  TEILFREISTELLUNGSQUOTE_AKTIEN: 0.3,

  /**
   * Teilfreistellungsquote for mixed funds (Mischfonds)
   */
  TEILFREISTELLUNGSQUOTE_MISCH: 0.15,

  /**
   * Teilfreistellungsquote for real estate funds (Immobilienfonds)
   */
  TEILFREISTELLUNGSQUOTE_IMMOBILIEN: 0.6,
} as const

/**
 * Freigrenze for private sales (§ 23 Abs. 3 Satz 5 EStG) by tax year.
 * 600 EUR up to and including 2023, 1000 EUR from 2024.
 * Without a year, the current rule (1000 EUR) applies. The function reads no clock.
 * @param taxYear - Optional tax year
 */
export function getPrivateSaleFreigrenze(taxYear?: number): number {
  if (taxYear !== undefined && taxYear <= PRIVATE_SALE_CONSTANTS.LAST_YEAR_OLD_FREIGRENZE) {
    return PRIVATE_SALE_CONSTANTS.FREIGRENZE_UNTIL_2023
  }
  return PRIVATE_SALE_CONSTANTS.FREIGRENZE_FROM_2024
}

/**
 * Maximum annual donation deduction under § 10b Abs. 1 Satz 1 Nr. 1 EStG
 * (20% of Gesamtbetrag der Einkünfte).
 *
 * @param totalIncome - Gesamtbetrag der Einkünfte in euros
 * @returns Maximum deductible donation amount in euros (rounded to cents)
 */
export function getMaxDonationDeduction(totalIncome: number): number {
  if (!Number.isFinite(totalIncome) || totalIncome <= 0) {
    return 0
  }
  return Math.round(totalIncome * DONATION_CONSTANTS.MAX_INCOME_DEDUCTION_RATE * 100) / 100
}


