/**
 * Ehegattensplitting vs. Einzelveranlagung tax comparison (§ 32a Abs. 5 EStG)
 * using the German income tax tariff (src/domain/income-tax-tariff.ts) and SolZ / Günstigerprüfung.
 */

import { calculateIncomeTax } from './income-tax-tariff'
import { DEFAULT_TAX_RATES, FREIBETRAG_CONSTANTS } from './tax-constants'

export interface PartnerIncomeInput {
  /** Taxable salary / pension income (zu versteuerndes Einkommen without capital gains) in EUR */
  taxableOtherIncome: number
  /** Gross capital gains (after Teilfreistellung) in EUR */
  capitalGains: number
}

export interface SplittingComparisonInput {
  partnerA: PartnerIncomeInput
  partnerB: PartnerIncomeInput
  /** Tax year for § 32a EStG tariff */
  taxYear?: number
  /** Church tax rate as decimal (0 = none, 0.08 = 8%, 0.09 = 9%) */
  churchTaxRate?: number
}

export interface SplittingComparisonResult {
  individualTaxPartnerA: number
  individualTaxPartnerB: number
  totalIndividualTax: number
  jointIncomeTax: number
  jointCapitalTax: number
  totalJointTax: number
  splittingAdvantage: number
  effectiveIndividualRatePercent: number
  effectiveJointRatePercent: number
  recommendedFiling: 'joint' | 'equal'
}

export function createDefaultSplittingComparisonInput(): SplittingComparisonInput {
  return {
    partnerA: { taxableOtherIncome: 85_000, capitalGains: 4_000 },
    partnerB: { taxableOtherIncome: 25_000, capitalGains: 500 },
    churchTaxRate: 0,
  }
}

function clampNonNegative(val: number): number {
  return Number.isFinite(val) ? Math.max(0, val) : 0
}

function computeIndividualTax(
  partner: PartnerIncomeInput,
  taxYear: number | undefined,
  churchTaxRate: number,
): number {
  const other = clampNonNegative(partner.taxableOtherIncome)
  const cap = clampNonNegative(partner.capitalGains)
  const taxableCap = Math.max(0, cap - FREIBETRAG_CONSTANTS.INDIVIDUAL / 2)

  const baseIncomeTax = calculateIncomeTax(other, taxYear)
  const abgeltungTax = taxableCap * DEFAULT_TAX_RATES.KAPITALERTRAGSTEUER

  // Günstigerprüfung (§ 32d Abs. 6 EStG): check if adding capital gains to tariff is cheaper
  const tariffWithCap = calculateIncomeTax(other + taxableCap, taxYear)
  const combinedTax = Math.min(baseIncomeTax + abgeltungTax, tariffWithCap)
  return combinedTax * (1 + churchTaxRate)
}

function computeJointTax(
  sumOther: number,
  sumCap: number,
  taxYear: number | undefined,
  churchTax: number,
) {
  const jointTaxableCap = Math.max(0, sumCap - FREIBETRAG_CONSTANTS.INDIVIDUAL)
  const jointBaseIncomeTax = 2 * calculateIncomeTax(sumOther / 2, taxYear)
  const jointAbgeltung = jointTaxableCap * DEFAULT_TAX_RATES.KAPITALERTRAGSTEUER
  const jointTariffWithCap = 2 * calculateIncomeTax((sumOther + jointTaxableCap) / 2, taxYear)

  const useGuenstiger = jointTariffWithCap < jointBaseIncomeTax + jointAbgeltung
  const jointIncomeTax = (useGuenstiger ? jointTariffWithCap : jointBaseIncomeTax) * (1 + churchTax)
  const jointCapitalTax = (useGuenstiger ? 0 : jointAbgeltung) * (1 + churchTax)
  return { jointIncomeTax, jointCapitalTax, totalJointTax: jointIncomeTax + jointCapitalTax }
}

export function calculateSplittingComparison(input: SplittingComparisonInput): SplittingComparisonResult {
  const churchTax = Math.min(0.1, clampNonNegative(input.churchTaxRate ?? 0))
  const aOther = clampNonNegative(input.partnerA.taxableOtherIncome)
  const aCap = clampNonNegative(input.partnerA.capitalGains)
  const bOther = clampNonNegative(input.partnerB.taxableOtherIncome)
  const bCap = clampNonNegative(input.partnerB.capitalGains)

  const individualTaxPartnerA = computeIndividualTax({ taxableOtherIncome: aOther, capitalGains: aCap }, input.taxYear, churchTax)
  const individualTaxPartnerB = computeIndividualTax({ taxableOtherIncome: bOther, capitalGains: bCap }, input.taxYear, churchTax)
  const totalIndividualTax = individualTaxPartnerA + individualTaxPartnerB

  const sumOther = aOther + bOther
  const sumCap = aCap + bCap
  const joint = computeJointTax(sumOther, sumCap, input.taxYear, churchTax)

  const splittingAdvantage = Math.max(0, totalIndividualTax - joint.totalJointTax)
  const totalGrossIncome = sumOther + sumCap
  const effectiveIndividualRatePercent =
    totalGrossIncome > 0 ? Math.round((totalIndividualTax / totalGrossIncome) * 1000) / 10 : 0
  const effectiveJointRatePercent =
    totalGrossIncome > 0 ? Math.round((joint.totalJointTax / totalGrossIncome) * 1000) / 10 : 0

  return {
    individualTaxPartnerA: Math.round(individualTaxPartnerA * 100) / 100,
    individualTaxPartnerB: Math.round(individualTaxPartnerB * 100) / 100,
    totalIndividualTax: Math.round(totalIndividualTax * 100) / 100,
    jointIncomeTax: Math.round(joint.jointIncomeTax * 100) / 100,
    jointCapitalTax: Math.round(joint.jointCapitalTax * 100) / 100,
    totalJointTax: Math.round(joint.totalJointTax * 100) / 100,
    splittingAdvantage: Math.round(splittingAdvantage * 100) / 100,
    effectiveIndividualRatePercent,
    effectiveJointRatePercent,
    recommendedFiling: splittingAdvantage >= 1 ? 'joint' : 'equal',
  }
}
