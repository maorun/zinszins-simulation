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
