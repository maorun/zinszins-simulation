/**
 * Versorgungsbezug (Beamtenpension) as other income source.
 * Freibetrag and Zuschlag follow § 19 Abs. 2 EStG and stay fixed in euro.
 */

import { calculateVersorgungsbezugTaxation } from '../versorgungsfreibetrag'
import type { OtherIncomeSource, OtherIncomeYearResult } from './types'

export interface VersorgungsbezugLogicOptions {
  /** Deduct the Werbungskosten-Pauschbetrag (false if another source used it in the same year) */
  includeWerbungskostenPauschbetrag?: boolean
}

export function applyVersorgungsbezugLogic(
  source: OtherIncomeSource,
  year: number,
  amounts: { grossMonthlyAmount: number; grossAnnualAmount: number },
  options: VersorgungsbezugLogicOptions = {},
): {
  grossMonthlyAmount: number
  grossAnnualAmount: number
  versorgungsbezugDetails?: OtherIncomeYearResult['versorgungsbezugDetails']
} {
  // A net amount is already taxed: Freibetrag and Zuschlag apply to gross amounts only
  if (source.type !== 'versorgungsbezug' || source.amountType !== 'gross') {
    return amounts
  }

  // Without a stored config (older or imported data), the first payment year is the start year
  const config = source.versorgungsbezugConfig ?? { firstPaymentYear: source.startYear }
  const isPaymentActive = year >= config.firstPaymentYear
  const grossAnnualAmount = isPaymentActive ? amounts.grossAnnualAmount : 0
  const firstYearMonthlyAmount = config.firstYearMonthlyAmount ?? source.monthlyAmount

  const taxation = calculateVersorgungsbezugTaxation({
    firstPaymentYear: config.firstPaymentYear,
    firstYearAnnualBezug: firstYearMonthlyAmount * 12,
    annualBezug: grossAnnualAmount,
    includeWerbungskostenPauschbetrag: options.includeWerbungskostenPauschbetrag,
  })

  return {
    grossMonthlyAmount: grossAnnualAmount / 12,
    grossAnnualAmount,
    versorgungsbezugDetails: {
      firstPaymentYear: config.firstPaymentYear,
      isPaymentActive,
      percentage: taxation.percentage,
      maxAmount: taxation.maxAmount,
      freibetrag: taxation.freibetrag,
      zuschlag: taxation.zuschlag,
      werbungskostenPauschbetrag: taxation.werbungskostenPauschbetrag,
      taxableAmount: taxation.taxableAmount,
    },
  }
}

/**
 * Annual amount of an other income source that enters the taxable income of the withdrawal phase.
 * A Versorgungsbezug enters with its taxable part after Versorgungsfreibetrag, Zuschlag and
 * Werbungskosten-Pauschbetrag (§ 19 Abs. 2 EStG). A survivor pension enters with its taxable part
 * after the Rentenfreibetrag (§ 22 EStG). All other sources enter with the gross amount.
 */
export function getTaxableOtherIncomeAmount(source: {
  grossAnnualAmount?: number
  versorgungsbezugDetails?: { taxableAmount: number }
  survivorPensionDetails?: { taxableAmount: number }
}): number {
  const details = source.versorgungsbezugDetails ?? source.survivorPensionDetails
  return details?.taxableAmount ?? (source.grossAnnualAmount || 0)
}
