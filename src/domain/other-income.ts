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
  IncomeAmountType,
  OtherIncomeSource,
  OtherIncomeYearResult,
  OtherIncomeResult,
  OtherIncomeConfiguration,
} from './other-income/types'

export { calculateOtherIncomeForYear, calculateOtherIncome } from './other-income/calculator'

export {
  createDefaultOtherIncomeSource,
  createDefaultRealEstateConfig,
  createDefaultKindergeldConfig,
  createDefaultElterngeldConfig,
  createDefaultBURenteConfig,
  createDefaultRuerupRenteConfig,
  createDefaultRiesterRenteConfig,
  createDefaultKapitallebensversicherungConfig,
  createDefaultPflegezusatzversicherungConfig,
  createDefaultRisikolebensversicherungConfig,
  getKindergeldAmount,
  getIncomeTypeDisplayName,
  getAmountTypeDisplayName,
} from './other-income/defaults'
