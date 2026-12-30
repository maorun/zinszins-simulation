/**
 * German capital gains tax breakdown calculator (§ 32d Abs. 1 EStG).
 *
 * Computes the exact split between:
 * - Abgeltungsteuer (25% base rate, reduced when church tax applies)
 * - Solidaritätszuschlag (5.5% of Abgeltungsteuer)
 * - Kirchensteuer (0%, 8% in Bavaria/Baden-Württemberg, or 9% in other states)
 *
 * Under § 32d Abs. 1 Satz 3 EStG, church tax is deductible as a special expense
 * directly in the Abgeltungsteuer formula:
 *   effectiveAbgeltungsteuer = 0.25 / (1 + 0.25 * kistRate)
 *
 * Resulting exact combined rates:
 * - 0% KiSt: 25.00% + 1.375% + 0.000% = 26.375%
 * - 8% KiSt: 24.51% + 1.348% + 1.961% = 27.8186%
 * - 9% KiSt: 24.45% + 1.345% + 2.200% = 27.9951%
 *
 * All calculations are deterministic and pure TypeScript.
 */

export type ChurchTaxRate = 0 | 0.08 | 0.09

export const CHURCH_TAX_RATES: readonly ChurchTaxRate[] = [0, 0.08, 0.09]
export const ABGELTUNGSTEUER_BASE_RATE = 0.25
export const SOLI_SURCHARGE_RATE = 0.055

const roundCents = (value: number): number => Math.round(value * 100) / 100

function clampNonNegative(value: number | undefined): number {
  if (value === undefined || !Number.isFinite(value)) {
    return 0
  }
  return Math.max(0, value)
}

function clampPercent(value: number | undefined): number {
  return Math.min(100, clampNonNegative(value))
}

function normalizeChurchTaxRate(rate: ChurchTaxRate | undefined): ChurchTaxRate {
  if (rate === 0.08 || rate === 0.09) {
    return rate
  }
  return 0
}

export interface CapitalGainsTaxBreakdownInput {
  /** Gross capital gain before Teilfreistellung and Sparer-Pauschbetrag in EUR */
  grossCapitalGain: number
  /** Partial exemption (Teilfreistellung) in percent (0-100, default: 0) */
  teilfreistellungPercent?: number
  /** Annual Sparer-Pauschbetrag in EUR (default: 0) */
  sparerPauschbetrag?: number
  /** Church tax rate as decimal: 0, 0.08, or 0.09 (default: 0) */
  churchTaxRate?: ChurchTaxRate
}

export interface EffectiveTaxRates {
  churchTaxRate: ChurchTaxRate
  abgeltungsteuerRate: number
  solidaritaetszuschlagRate: number
  kirchensteuerRate: number
  combinedRate: number
}

export interface CapitalGainsTaxBreakdownResult {
  grossCapitalGain: number
  teilfreistellungPercent: number
  teilfreistellungAmount: number
  gainAfterTeilfreistellung: number
  sparerPauschbetrag: number
  usedSparerPauschbetrag: number
  unusedSparerPauschbetrag: number
  taxableGain: number
  rates: EffectiveTaxRates
  abgeltungsteuerAmount: number
  solidaritaetszuschlagAmount: number
  kirchensteuerAmount: number
  totalTaxAmount: number
  netCapitalGain: number
  effectiveTaxRateOnGross: number
  /** Annual tax saved by exiting church tax (compared to 0% KiSt) in EUR */
  churchTaxExitSavings: number
  /** Tax saved on this gain by the utilized Sparer-Pauschbetrag in EUR */
  sparerPauschbetragSavings: number
  /** Annual tax saved if the full Sparer-Pauschbetrag is utilized in EUR */
  fullSparerPauschbetragSavings: number
}

/**
 * Computes exact effective tax rates under § 32d Abs. 1 EStG for 0%, 8%, or 9% church tax.
 */
export function calculateEffectiveCapitalGainsRates(churchTaxRate: ChurchTaxRate = 0): EffectiveTaxRates {
  const normalizedRate = normalizeChurchTaxRate(churchTaxRate)
  const abgeltungsteuerRate = ABGELTUNGSTEUER_BASE_RATE / (1 + ABGELTUNGSTEUER_BASE_RATE * normalizedRate)
  const solidaritaetszuschlagRate = abgeltungsteuerRate * SOLI_SURCHARGE_RATE
  const kirchensteuerRate = abgeltungsteuerRate * normalizedRate
  const combinedRate = abgeltungsteuerRate + solidaritaetszuschlagRate + kirchensteuerRate

  return {
    churchTaxRate: normalizedRate,
    abgeltungsteuerRate,
    solidaritaetszuschlagRate,
    kirchensteuerRate,
    combinedRate,
  }
}

function computeTaxAmounts(taxableGain: number, rates: EffectiveTaxRates) {
  const abgeltungsteuerAmount = roundCents(taxableGain * rates.abgeltungsteuerRate)
  const solidaritaetszuschlagAmount = roundCents(taxableGain * rates.solidaritaetszuschlagRate)
  const kirchensteuerAmount = roundCents(taxableGain * rates.kirchensteuerRate)
  const totalTaxAmount = roundCents(abgeltungsteuerAmount + solidaritaetszuschlagAmount + kirchensteuerAmount)
  return { abgeltungsteuerAmount, solidaritaetszuschlagAmount, kirchensteuerAmount, totalTaxAmount }
}

/**
 * Computes the complete German capital gains tax breakdown for a given gain,
 * Teilfreistellung, Sparer-Pauschbetrag, and church tax rate.
 */
export function calculateCapitalGainsTaxBreakdown(
  input: CapitalGainsTaxBreakdownInput,
): CapitalGainsTaxBreakdownResult {
  const grossCapitalGain = roundCents(clampNonNegative(input.grossCapitalGain))
  const teilfreistellungPercent = clampPercent(input.teilfreistellungPercent)
  const sparerPauschbetrag = roundCents(clampNonNegative(input.sparerPauschbetrag))
  const rates = calculateEffectiveCapitalGainsRates(input.churchTaxRate)

  const teilfreistellungAmount = roundCents(grossCapitalGain * (teilfreistellungPercent / 100))
  const gainAfterTeilfreistellung = roundCents(grossCapitalGain - teilfreistellungAmount)
  const usedSparerPauschbetrag = roundCents(Math.min(gainAfterTeilfreistellung, sparerPauschbetrag))
  const unusedSparerPauschbetrag = roundCents(Math.max(0, sparerPauschbetrag - gainAfterTeilfreistellung))
  const taxableGain = roundCents(Math.max(0, gainAfterTeilfreistellung - usedSparerPauschbetrag))

  const amounts = computeTaxAmounts(taxableGain, rates)
  const netCapitalGain = roundCents(grossCapitalGain - amounts.totalTaxAmount)
  const effectiveTaxRateOnGross = grossCapitalGain > 0 ? amounts.totalTaxAmount / grossCapitalGain : 0

  const zeroKistRates = calculateEffectiveCapitalGainsRates(0)
  const zeroKistAmounts = computeTaxAmounts(taxableGain, zeroKistRates)
  const churchTaxExitSavings = roundCents(Math.max(0, amounts.totalTaxAmount - zeroKistAmounts.totalTaxAmount))

  const sparerPauschbetragSavings = roundCents(usedSparerPauschbetrag * rates.combinedRate)
  const fullSparerPauschbetragSavings = roundCents(sparerPauschbetrag * rates.combinedRate)

  return {
    grossCapitalGain,
    teilfreistellungPercent,
    teilfreistellungAmount,
    gainAfterTeilfreistellung,
    sparerPauschbetrag,
    usedSparerPauschbetrag,
    unusedSparerPauschbetrag,
    taxableGain,
    rates,
    ...amounts,
    netCapitalGain,
    effectiveTaxRateOnGross,
    churchTaxExitSavings,
    sparerPauschbetragSavings,
    fullSparerPauschbetragSavings,
  }
}

/**
 * Computes tax breakdown scenarios for all three church tax rates (0%, 8%, 9%).
 */
export function calculateChurchTaxRateComparison(
  input: Omit<CapitalGainsTaxBreakdownInput, 'churchTaxRate'>,
): CapitalGainsTaxBreakdownResult[] {
  return CHURCH_TAX_RATES.map(churchTaxRate =>
    calculateCapitalGainsTaxBreakdown({ ...input, churchTaxRate }),
  )
}
