/**
 * Statutory pension deferral bonus (+0.5% per month under § 77 Abs. 2 SGB VI)
 * and Flexirente partial-pension model (§ 42 SGB VI) with § 22 EStG taxation.
 */

import {
  applyPensionWerbungskostenPauschbetrag,
  calculateBesteuerungsanteil,
} from './statutory-pension'

export const FLEXIRENTE_CONSTANTS = {
  /** Monthly deferral bonus rate under § 77 Abs. 2 Satz 1 Nr. 2b SGB VI (0.5%) */
  DEFERRAL_BONUS_PER_MONTH: 0.005,
  /** Minimum partial pension share under § 42 Abs. 2 SGB VI (10%) */
  MIN_PARTIAL_PENSION_SHARE: 0.1,
} as const

export interface FlexirenteInput {
  /** Standard monthly gross pension at Regelaltersgrenze in EUR */
  baseMonthlyPension: number
  /** Months deferred past Regelaltersgrenze (0..60) */
  deferralMonths: number
  /** Partial pension share drawn during deferral phase (0 = full deferral, 0.10..0.99 = Flexirente Teilrente) */
  partialPensionShareDuringDeferral: number
  /** Calendar year when the full/deferred pension starts (for § 22 EStG Besteuerungsanteil) */
  retirementStartYear: number
  /** Marginal income tax rate in retirement (0..0.48) */
  marginalTaxRate: number
}

export interface FlexirenteResult {
  deferralMonths: number
  partialPensionShareDuringDeferral: number
  deferredShare: number
  deferralBonusFactor: number
  effectiveBonusPercent: number
  monthlyGrossDuringDeferral: number
  monthlyGrossAfterDeferral: number
  annualGrossAfterDeferral: number
  taxablePercentage: number
  annualTaxableAmount: number
  annualIncomeTax: number
  monthlyNetAfterDeferral: number
  standardMonthlyNet: number
  monthlyNetGain: number
  foregoneGrossDuringDeferral: number
  breakevenYears: number | null
}

export function createDefaultFlexirenteInput(): FlexirenteInput {
  return {
    baseMonthlyPension: 1_800,
    deferralMonths: 24,
    partialPensionShareDuringDeferral: 0,
    retirementStartYear: 2030,
    marginalTaxRate: 0.25,
  }
}

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min
  return Math.min(max, Math.max(min, value))
}

function computeNetAnnualPension(annualGross: number, taxablePercentage: number, marginalTaxRate: number): {
  taxableAmount: number
  incomeTax: number
  annualNet: number
} {
  const grossTaxable = annualGross * (taxablePercentage / 100)
  const { totalTaxableAmount: taxableAmount } = applyPensionWerbungskostenPauschbetrag([grossTaxable])
  const incomeTax = taxableAmount * marginalTaxRate
  return {
    taxableAmount,
    incomeTax,
    annualNet: Math.max(0, annualGross - incomeTax),
  }
}

export function calculateFlexirente(input: FlexirenteInput): FlexirenteResult {
  const baseMonthly = clamp(input.baseMonthlyPension, 0, 100_000)
  const deferralMonths = Math.floor(clamp(input.deferralMonths, 0, 120))
  const rawShare = clamp(input.partialPensionShareDuringDeferral, 0, 1)
  const partialShare = rawShare > 0 && rawShare < 0.1 ? 0.1 : rawShare
  const deferredShare = 1 - partialShare
  const startYear = Math.floor(clamp(input.retirementStartYear, 2005, 2100))
  const taxRate = clamp(input.marginalTaxRate, 0, 0.5)

  const deferralBonusFactor = 1 + deferralMonths * FLEXIRENTE_CONSTANTS.DEFERRAL_BONUS_PER_MONTH
  const effectiveBonusPercent = Math.round((deferralBonusFactor - 1) * deferredShare * 1000) / 10

  const monthlyGrossDuringDeferral = baseMonthly * partialShare
  const monthlyGrossAfterDeferral =
    baseMonthly * partialShare + baseMonthly * deferredShare * deferralBonusFactor
  const annualGrossAfterDeferral = monthlyGrossAfterDeferral * 12

  const taxablePercentage = calculateBesteuerungsanteil(startYear)
  const deferredNet = computeNetAnnualPension(annualGrossAfterDeferral, taxablePercentage, taxRate)
  const standardNet = computeNetAnnualPension(baseMonthly * 12, taxablePercentage, taxRate)

  const monthlyNetAfterDeferral = deferredNet.annualNet / 12
  const standardMonthlyNet = standardNet.annualNet / 12
  const monthlyNetGain = monthlyNetAfterDeferral - standardMonthlyNet

  const foregoneGrossDuringDeferral = (baseMonthly - monthlyGrossDuringDeferral) * deferralMonths
  const monthlyGrossGain = monthlyGrossAfterDeferral - baseMonthly
  const breakevenYears =
    monthlyGrossGain > 0 && foregoneGrossDuringDeferral > 0
      ? Math.round((foregoneGrossDuringDeferral / monthlyGrossGain / 12) * 10) / 10
      : null

  return {
    deferralMonths,
    partialPensionShareDuringDeferral: partialShare,
    deferredShare,
    deferralBonusFactor: Math.round(deferralBonusFactor * 10_000) / 10_000,
    effectiveBonusPercent,
    monthlyGrossDuringDeferral: Math.round(monthlyGrossDuringDeferral * 100) / 100,
    monthlyGrossAfterDeferral: Math.round(monthlyGrossAfterDeferral * 100) / 100,
    annualGrossAfterDeferral: Math.round(annualGrossAfterDeferral * 100) / 100,
    taxablePercentage,
    annualTaxableAmount: Math.round(deferredNet.taxableAmount * 100) / 100,
    annualIncomeTax: Math.round(deferredNet.incomeTax * 100) / 100,
    monthlyNetAfterDeferral: Math.round(monthlyNetAfterDeferral * 100) / 100,
    standardMonthlyNet: Math.round(standardMonthlyNet * 100) / 100,
    monthlyNetGain: Math.round(monthlyNetGain * 100) / 100,
    foregoneGrossDuringDeferral: Math.round(foregoneGrossDuringDeferral * 100) / 100,
    breakevenYears,
  }
}
