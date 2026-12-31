/**
 * Types and utilities for other income sources (Andere Einkünfte)
 * This includes rental income, pension, side business income, etc.
 */

export type {
  IncomeType,
  RealEstateConfig,
  KindergeldConfig,
  BURenteConfig,
  KapitallebensversicherungConfig,
  PflegezusatzversicherungConfig,
  RisikolebensversicherungConfig,
  KinderBildungConfig,
  ElterngeldConfig,
  RuerupRenteConfig,
  RiesterRenteConfig,
  VersorgungsbezugConfig,
  SurvivorPensionConfig,
  IncomeAmountType,
  OtherIncomeSource,
  OtherIncomeYearResult,
  OtherIncomeResult,
  OtherIncomeConfiguration,
} from './other-income/types'

export { calculateOtherIncomeForYear, calculateOtherIncome } from './other-income/calculator'
export { getTaxableOtherIncomeAmount } from './other-income/versorgungsbezug'
export { syncSurvivorPensionMonthlyAmount, calculateSurvivorPensionForYear } from './other-income/survivor-pension'

export {
  createDefaultOtherIncomeSource,
  createDefaultRealEstateConfig,
  createDefaultKindergeldConfig,
  createDefaultElterngeldConfig,
  createDefaultBURenteConfig,
  createDefaultRuerupRenteConfig,
  createDefaultRiesterRenteConfig,
  createDefaultVersorgungsbezugConfig,
  createDefaultSurvivorPensionConfig,
  createDefaultKapitallebensversicherungConfig,
  createDefaultPflegezusatzversicherungConfig,
  createDefaultRisikolebensversicherungConfig,
  getKindergeldAmount,
  getIncomeTypeDisplayName,
  getAmountTypeDisplayName,
} from './other-income/defaults'
