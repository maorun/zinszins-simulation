/**
 * Centralized German tax constants for consistent usage across the application
 *
 * This module contains common tax-related constants used throughout the application.
 * All amounts are in euros (€).
 */

import { FREIBETRAG_CONSTANTS, PRIVATE_SALE_CONSTANTS } from '../domain/tax-constants'
export { FREIBETRAG_CONSTANTS }

/**
 * Helper function to get the appropriate Freibetrag based on planning mode
 * @param planningMode - Whether planning for 'individual' or 'couple'
 * @returns The applicable Freibetrag amount in euros
 */
export function getFreibetragForPlanningMode(planningMode: 'individual' | 'couple'): number {
  return planningMode === 'couple' ? FREIBETRAG_CONSTANTS.COUPLE : FREIBETRAG_CONSTANTS.INDIVIDUAL
}

/**
 * Check if a given amount matches a standard Freibetrag value
 * Useful for determining if user has customized the value
 * @param amount - The amount to check
 * @returns true if the amount is a standard Freibetrag value
 */
export function isStandardFreibetragValue(amount: number): boolean {
  return (
    amount === FREIBETRAG_CONSTANTS.INDIVIDUAL ||
    amount === FREIBETRAG_CONSTANTS.COUPLE ||
    amount === FREIBETRAG_CONSTANTS.LEGACY_INDIVIDUAL ||
    amount === FREIBETRAG_CONSTANTS.LEGACY_COUPLE
  )
}

export { PRIVATE_SALE_CONSTANTS } from '../domain/tax-constants'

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
