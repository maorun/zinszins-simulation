/**
 * Business constants for the application
 * 
 * This module contains domain-specific constants for retirement planning,
 * tax calculations, and financial thresholds used throughout the application.
 */

/**
 * Retirement readiness income thresholds
 * These values are used to assess whether retirement income is adequate
 */
export const RETIREMENT_INCOME_THRESHOLDS = {
  /**
   * Minimum acceptable monthly income during retirement (in EUR)
   * Below this threshold, retirement income is considered inadequate
   */
  MIN_MONTHLY_INCOME: 2000,

  /**
   * Good monthly income during retirement (in EUR)
   * At or above this threshold, retirement income is considered good
   */
  GOOD_MONTHLY_INCOME: 3000,
} as const

/**
 * Safe withdrawal rule constants
 * Based on the 4% safe withdrawal rule for retirement planning
 */
export const SAFE_WITHDRAWAL_RULE = {
  /**
   * Capital multiplier for the 4% safe withdrawal rule
   * Capital should be at least 25x annual expenses (100% / 4% = 25)
   */
  CAPITAL_MULTIPLIER: 25,

  /**
   * Standard safe withdrawal rate (as a decimal)
   */
  SAFE_WITHDRAWAL_RATE: 0.04,
} as const

export { DEFAULT_TAX_RATES } from '@domain/tax-constants'
export { PERCENTILE_CONSTANTS } from '@domain/value-at-risk'

