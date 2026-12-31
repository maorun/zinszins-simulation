/**
 * Tax calculation helpers for other income sources, including
 * Leibrenten-Besteuerung, Kapitallebensversicherung tax exemptions,
 * and Altersentlastungsbetrag (§ 24a EStG).
 */

import {
  calculateAltersentlastungsbetrag,
  isAltersentlastungsbetragEligibleIncomeType,
  type AltersentlastungsbetragResult,
} from '../altersentlastungsbetrag'

import type { OtherIncomeSource, OtherIncomeYearResult } from './types'

// Helper: Calculate taxable amount for BU-Rente
function getBURenteTaxableAmount(
  buRenteDetails: OtherIncomeYearResult['buRenteDetails'],
  applyLeibrentenBesteuerung: boolean,
  grossAnnualAmount: number,
): number {
  if (applyLeibrentenBesteuerung && buRenteDetails?.taxableAmount !== undefined) {
    return buRenteDetails.taxableAmount
  }
  return grossAnnualAmount
}

// Helper: Calculate taxable amount for special income types
function calculateTaxableAmount(
  source: OtherIncomeSource,
  grossAnnualAmount: number,
  buRenteDetails?: OtherIncomeYearResult['buRenteDetails'],
  kapitallebensversicherungDetails?: OtherIncomeYearResult['kapitallebensversicherungDetails'],
): number {
  // For Pflegezusatzversicherung, benefits are tax-free in Germany (§ 3 Nr. 1a EStG)
  if (source.type === 'pflegezusatzversicherung') {
    return 0
  }

  // For Kapitallebensversicherung, only tax the taxable portion of gains
  if (source.type === 'kapitallebensversicherung' && kapitallebensversicherungDetails?.taxableGains !== undefined) {
    return kapitallebensversicherungDetails.taxableGains
  }

  // For BU-Rente with Leibrenten-Besteuerung, only tax the Ertragsanteil
  if (source.type === 'bu_rente') {
    return getBURenteTaxableAmount(
      buRenteDetails,
      source.buRenteConfig?.applyLeibrentenBesteuerung ?? false,
      grossAnnualAmount,
    )
  }

  return grossAnnualAmount
}

export function calculateTaxAndNet(
  source: OtherIncomeSource,
  grossAnnualAmount: number,
  buRenteDetails?: OtherIncomeYearResult['buRenteDetails'],
  kapitallebensversicherungDetails?: OtherIncomeYearResult['kapitallebensversicherungDetails'],
  precomputedTaxation?: { taxableAmount: number },
): { taxAmount: number; netAnnualAmount: number; netMonthlyAmount: number } {
  if (source.amountType !== 'gross') {
    return {
      taxAmount: 0,
      netAnnualAmount: grossAnnualAmount,
      netMonthlyAmount: grossAnnualAmount / 12,
    }
  }

  // A Versorgungsbezug (§ 19 Abs. 2 EStG) and a survivor pension (§ 22 EStG) bring their own taxable part
  const hasOwnTaxation = source.type === 'versorgungsbezug' || source.type === 'survivor_pension'
  const taxableAmount =
    hasOwnTaxation && precomputedTaxation
      ? precomputedTaxation.taxableAmount
      : calculateTaxableAmount(source, grossAnnualAmount, buRenteDetails, kapitallebensversicherungDetails)

  const taxAmount = taxableAmount * (source.taxRate / 100)
  const netAnnualAmount = grossAnnualAmount - taxAmount
  return {
    taxAmount,
    netAnnualAmount,
    netMonthlyAmount: netAnnualAmount / 12,
  }
}

export function applyAltersentlastungsbetragToYearSources(
  sources: OtherIncomeYearResult[],
  birthYear: number,
  year: number,
): AltersentlastungsbetragResult {
  const eligibleSources = sources.filter(
    s =>
      s.source.amountType === 'gross' &&
      s.grossAnnualAmount > 0 &&
      isAltersentlastungsbetragEligibleIncomeType(s.source.type),
  )

  const eligibleIncome = eligibleSources.reduce((sum, s) => sum + s.grossAnnualAmount, 0)
  const details = calculateAltersentlastungsbetrag(eligibleIncome, birthYear, year)

  if (details.deduction > 0 && eligibleIncome > 0) {
    for (const s of eligibleSources) {
      const sourceDeduction = details.deduction * (s.grossAnnualAmount / eligibleIncome)
      const taxReduction = sourceDeduction * (s.source.taxRate / 100)
      s.taxAmount = Math.max(0, s.taxAmount - taxReduction)
      s.netAnnualAmount = s.grossAnnualAmount - s.taxAmount
      s.netMonthlyAmount = s.netAnnualAmount / 12
    }
  }

  return details
}
