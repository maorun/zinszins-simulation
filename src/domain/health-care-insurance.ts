/**
 * Types and utilities for German health and care insurance (Kranken- und Pflegeversicherung) integration
 *
 * German health and care insurance contributions vary significantly between:
 * - Pre-retirement (Vorrente): Higher contribution rates, typically based on income
 * - During retirement (Rente): Different contribution rates for retirees
 *
 * These contributions should be deducted from withdrawal amounts.
 */

export type {
  HealthCarePlanningMode,
  CoupleHealthInsuranceStrategy,
  FamilyInsuranceThresholds,
  CoupleHealthInsuranceConfig,
  StatutoryHealthInsuranceStatus,
  HealthCareInsuranceConfig,
  HealthCareInsuranceYearResult,
  CoupleHealthInsurancePersonResult,
  CoupleHealthInsuranceYearResult,
  HealthCareInsuranceResult,
  CoupleHealthCareInsuranceResult,
} from './health-care-insurance/types'

export {
  countChildrenUnder25,
  calculateCareInsuranceChildReduction,
  calculateHealthCareInsuranceForYear,
  calculateHealthCareInsurance,
} from './health-care-insurance/individual'

export {
  calculateCoupleHealthInsuranceForYear,
  calculateCoupleHealthCareInsurance,
} from './health-care-insurance/couple'

export {
  createDefaultFamilyInsuranceThresholds,
  createDefaultCoupleHealthInsuranceConfig,
  createDefaultHealthCareInsuranceConfig,
  getHealthCareInsuranceDisplayInfo,
} from './health-care-insurance/defaults'
