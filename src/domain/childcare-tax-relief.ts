/**
 * Deductible child-care costs (§ 10 Abs. 1 Nr. 5 EStG, Jahressteuergesetz 2024 / from 2025)
 * and ETF savings-boost projection.
 *
 * Since 2025: 80% of eligible child-care costs are deductible as Sonderausgaben,
 * up to 4,800 EUR deduction per child per year (from max 6,000 EUR annual costs per child).
 */

import { calculateIncomeTax } from './income-tax-tariff'
import { DEFAULT_TAX_RATES } from './tax-constants'

export const CHILDCARE_RELIEF_CONSTANTS = {
  /** Deductible share of child-care costs from 2025 (§ 10 Abs. 1 Nr. 5 EStG): 80% */
  DEDUCTIBLE_RATE: 0.8,
  /** Maximum deductible amount per child per year from 2025: 4,800 EUR */
  MAX_DEDUCTION_PER_CHILD_EUR: 4_800,
  /** Equity ETF Teilfreistellung (30%) */
  EQUITY_ETF_TEILFREISTELLUNG: 0.3,
} as const

export interface ChildcareTaxReliefInput {
  numberOfChildren: number
  annualChildcareCostPerChild: number
  taxableIncome: number
  isJointFiling: boolean
  yearsOfChildcare: number
  totalInvestmentHorizonYears: number
  etfAnnualReturn: number
  taxYear?: number
}

export interface ChildcareTaxReliefResult {
  numberOfChildren: number
  rawDeductiblePerChild: number
  cappedDeductiblePerChild: number
  totalAnnualDeduction: number
  annualIncomeTaxSavings: number
  monthlyTaxSavingsCashflow: number
  totalTaxSavingsInvested: number
  etfNetCapitalAtHorizon: number
}

export function createDefaultChildcareTaxReliefInput(): ChildcareTaxReliefInput {
  return {
    numberOfChildren: 2,
    annualChildcareCostPerChild: 4_500,
    taxableIncome: 85_000,
    isJointFiling: true,
    yearsOfChildcare: 6,
    totalInvestmentHorizonYears: 18,
    etfAnnualReturn: 0.06,
  }
}

function clampNonNegative(val: number): number {
  return Number.isFinite(val) ? Math.max(0, val) : 0
}

function computeTariff(income: number, isJointFiling: boolean, taxYear?: number): number {
  const norm = Math.max(0, income)
  return isJointFiling ? 2 * calculateIncomeTax(norm / 2, taxYear) : calculateIncomeTax(norm, taxYear)
}

export function calculateChildcareTaxRelief(
  input: ChildcareTaxReliefInput,
): ChildcareTaxReliefResult {
  const children = Math.floor(Math.min(10, clampNonNegative(input.numberOfChildren)))
  const costPerChild = clampNonNegative(input.annualChildcareCostPerChild)
  const income = clampNonNegative(input.taxableIncome)
  const yearsCare = Math.floor(Math.min(14, clampNonNegative(input.yearsOfChildcare)))
  const horizonYears = Math.max(yearsCare, Math.floor(Math.min(40, clampNonNegative(input.totalInvestmentHorizonYears))))
  const etfReturn = Math.min(0.2, clampNonNegative(input.etfAnnualReturn))

  const rawDeductiblePerChild = costPerChild * CHILDCARE_RELIEF_CONSTANTS.DEDUCTIBLE_RATE
  const cappedDeductiblePerChild = Math.min(
    CHILDCARE_RELIEF_CONSTANTS.MAX_DEDUCTION_PER_CHILD_EUR,
    rawDeductiblePerChild,
  )
  const totalAnnualDeduction = children * cappedDeductiblePerChild

  const taxWithout = computeTariff(income, input.isJointFiling, input.taxYear)
  const taxWith = computeTariff(Math.max(0, income - totalAnnualDeduction), input.isJointFiling, input.taxYear)
  const annualIncomeTaxSavings = Math.max(0, taxWithout - taxWith)
  const monthlyTaxSavingsCashflow = annualIncomeTaxSavings / 12

  let etfGross = 0
  for (let y = 0; y < horizonYears; y++) {
    const contribution = y < yearsCare ? annualIncomeTaxSavings : 0
    etfGross = (etfGross + contribution) * (1 + etfReturn)
  }

  const totalTaxSavingsInvested = annualIncomeTaxSavings * yearsCare
  const etfEffectiveTax =
    DEFAULT_TAX_RATES.KAPITALERTRAGSTEUER * (1 - CHILDCARE_RELIEF_CONSTANTS.EQUITY_ETF_TEILFREISTELLUNG)
  const etfNetCapitalAtHorizon =
    etfGross - Math.max(0, etfGross - totalTaxSavingsInvested) * etfEffectiveTax

  return {
    numberOfChildren: children,
    rawDeductiblePerChild: Math.round(rawDeductiblePerChild * 100) / 100,
    cappedDeductiblePerChild: Math.round(cappedDeductiblePerChild * 100) / 100,
    totalAnnualDeduction: Math.round(totalAnnualDeduction * 100) / 100,
    annualIncomeTaxSavings: Math.round(annualIncomeTaxSavings * 100) / 100,
    monthlyTaxSavingsCashflow: Math.round(monthlyTaxSavingsCashflow * 100) / 100,
    totalTaxSavingsInvested: Math.round(totalTaxSavingsInvested * 100) / 100,
    etfNetCapitalAtHorizon: Math.round(etfNetCapitalAtHorizon * 100) / 100,
  }
}
