/**
 * Riester-Rente harmful early-cancellation clawback calculator (§ 93 EStG).
 *
 * On schädliche Verwendung (early cancellation before retirement), the saver must repay:
 * 1. All received state allowances (Grundzulage + Kinderzulagen)
 * 2. All Sonderausgaben tax savings (§ 10a EStG) exceeding the Zulagen
 * Additionally, the remaining investment gains (contractValue - ownContributions - repaidStateBenefits)
 * are taxed as other income (§ 22 Nr. 5 Satz 2 EStG; halved if age >= 60/62 and >= 12 years duration).
 */

export interface RiesterClawbackInput {
  /** Current Riester contract surrender value (before clawback) in EUR */
  contractValue: number
  /** Total own net contributions paid into the contract in EUR */
  totalOwnContributions: number
  /** Total state allowances (Grundzulage + Kinderzulagen) received in EUR */
  totalZulagenReceived: number
  /** Total additional § 10a EStG tax savings received in EUR */
  totalTaxSavingsReceived: number
  /** Marginal income tax rate in the cancellation year (0..0.48) */
  marginalTaxRate: number
  /** Contract duration at cancellation in years */
  contractYears: number
  /** Saver age at cancellation in years */
  ageAtCancellation: number
  /** Optional cancellation fee charged by provider in EUR */
  cancellationFee: number
}

export interface RiesterClawbackResult {
  contractValue: number
  zulagenClawback: number
  taxSavingsClawback: number
  totalStateClawback: number
  cancellationFee: number
  taxableGainsFull: number
  halvedTaxationApplies: boolean
  taxableGainsAfterRelief: number
  gainsIncomeTax: number
  netSurrenderPayout: number
  effectiveLossPercent: number
}

export function createDefaultRiesterClawbackInput(): RiesterClawbackInput {
  return {
    contractValue: 28_000,
    totalOwnContributions: 16_000,
    totalZulagenReceived: 4_500,
    totalTaxSavingsReceived: 2_500,
    marginalTaxRate: 0.35,
    contractYears: 12,
    ageAtCancellation: 45,
    cancellationFee: 150,
  }
}

function clampNonNegative(value: number): number {
  return Number.isFinite(value) ? Math.max(0, value) : 0
}

export function calculateRiesterClawback(input: RiesterClawbackInput): RiesterClawbackResult {
  const contractValue = clampNonNegative(input.contractValue)
  const ownContributions = clampNonNegative(input.totalOwnContributions)
  const zulagenClawback = clampNonNegative(input.totalZulagenReceived)
  const taxSavingsClawback = clampNonNegative(input.totalTaxSavingsReceived)
  const fee = clampNonNegative(input.cancellationFee)
  const taxRate = Math.min(0.5, clampNonNegative(input.marginalTaxRate))
  const contractYears = Math.floor(clampNonNegative(input.contractYears))
  const age = Math.floor(clampNonNegative(input.ageAtCancellation))

  const totalStateClawback = zulagenClawback + taxSavingsClawback

  // § 22 Nr. 5 Satz 2 EStG: taxable gain = contractValue - ownContributions - zulagenClawback
  // (taxSavingsReceived were granted outside the contract via income tax return)
  const taxableGainsFull = Math.max(0, contractValue - ownContributions - zulagenClawback)

  // Halbeinkünfteverfahren (§ 20 Abs. 1 Nr. 6 Satz 2 EStG analog): age >= 62 and >= 12 years
  const halvedTaxationApplies = age >= 62 && contractYears >= 12
  const taxableGainsAfterRelief = halvedTaxationApplies ? taxableGainsFull * 0.5 : taxableGainsFull
  const gainsIncomeTax = taxableGainsAfterRelief * taxRate

  const netSurrenderPayout = Math.max(0, contractValue - totalStateClawback - fee - gainsIncomeTax)
  const effectiveLossPercent =
    contractValue > 0 ? Math.round(((contractValue - netSurrenderPayout) / contractValue) * 1000) / 10 : 0

  return {
    contractValue: Math.round(contractValue * 100) / 100,
    zulagenClawback: Math.round(zulagenClawback * 100) / 100,
    taxSavingsClawback: Math.round(taxSavingsClawback * 100) / 100,
    totalStateClawback: Math.round(totalStateClawback * 100) / 100,
    cancellationFee: Math.round(fee * 100) / 100,
    taxableGainsFull: Math.round(taxableGainsFull * 100) / 100,
    halvedTaxationApplies,
    taxableGainsAfterRelief: Math.round(taxableGainsAfterRelief * 100) / 100,
    gainsIncomeTax: Math.round(gainsIncomeTax * 100) / 100,
    netSurrenderPayout: Math.round(netSurrenderPayout * 100) / 100,
    effectiveLossPercent,
  }
}
