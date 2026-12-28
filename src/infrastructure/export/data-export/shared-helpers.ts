import type { ReadonlyRecord } from '~/types'

/**
 * Shared helper functions and labels for data export
 */

const WITHDRAWAL_STRATEGY_LABELS: ReadonlyRecord<string, string> = {
  '4prozent': '4% Regel',
  '3prozent': '3% Regel',
  variabel_prozent: 'Variabler Prozentsatz',
  monatlich_fest: 'Monatliche Entnahme',
  dynamisch: 'Dynamische Strategie',
  bucket_strategie: 'Bucket Strategie',
  rmd: 'RMD Strategie',
  kapitalerhalt: 'Kapitalerhalt',
  steueroptimiert: 'Steueroptimierte Entnahme',
}

/**
 * Helper function to get German label for withdrawal strategy
 */
export function getWithdrawalStrategyLabel(strategy: string): string {
  return WITHDRAWAL_STRATEGY_LABELS[strategy] || strategy
}

/**
 * Checks if a savings plan element is active in a given year.
 * Compares the year against the element's start and end dates.
 *
 * @param element - The savings plan element with start/end properties
 * @param year - The year to check for activity
 * @returns true if the element is active in the given year, false otherwise
 */
function isElementActiveInYear(element: Record<string, unknown>, year: number): boolean {
  const startYear = new Date(element.start as string).getFullYear()
  const endYear = element.end ? new Date(element.end as string).getFullYear() : new Date().getFullYear() + 50

  return year >= startYear && year <= endYear
}

/**
 * Retrieves the yearly contribution amount from an element with multiple fallback properties.
 * Checks various property names to handle different data structures.
 *
 * @param element - The savings plan element with contribution amount
 * @returns The yearly contribution amount, or 0 if not found
 */
function getYearlyAmountFromElement(element: Record<string, unknown>): number {
  return (element.einzahlung as number) || (element.amount as number) || (element.monthlyAmount as number) || 0
}

/**
 * Calculate the contribution amount for a specific year and payment frequency.
 * Handles both monthly and yearly contributions, applying the appropriate conversion.
 *
 * @param element - The contribution element to process
 * @param year - The year to calculate contribution for
 * @param isMonthly - Whether to calculate monthly (true) or yearly (false) contribution
 * @returns The contribution amount for the specified period
 */
export function getElementContributionForYear(element: unknown, year: number, isMonthly: boolean): number {
  if (typeof element !== 'object' || element === null) {
    return 0
  }

  const elem = element as Record<string, unknown>

  if (!isElementActiveInYear(elem, year)) {
    return 0
  }

  const yearlyAmount = getYearlyAmountFromElement(elem)
  return isMonthly ? yearlyAmount / 12 : yearlyAmount
}
