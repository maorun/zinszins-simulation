/**
 * Gold and ETC holding period tax calculator (German tax law only).
 *
 * Compares:
 * 1. Physical-delivery gold ETCs (e.g. Xetra-Gold, Euwax Gold II):
 *    - Treated as private sale transactions under § 23 Abs. 1 Satz 1 Nr. 2 EStG.
 *    - Tax-free after a holding period of more than 12 months (> 1 year).
 *    - Within <= 12 months: Freigrenze applies (1.000 € since 2024, 600 € until 2023).
 *      If total gain is strictly below the Freigrenze, it is tax-free; at or above, the full gain
 *      is taxed at the personal income tax rate.
 * 2. Swap-based / non-physical gold ETCs:
 *    - Subject to Abgeltungsteuer (25%) + Solidaritätszuschlag (5.5% of Abgeltungsteuer = 26.375%)
 *      + optional Kirchensteuer (8% or 9%), regardless of holding period.
 *    - Sparer-Pauschbetrag reduces the taxable gain.
 *
 * All calculations are deterministic and read no clock.
 */

import {
  DEFAULT_TAX_RATES,
  FREIBETRAG_CONSTANTS,
  getPrivateSaleFreigrenze,
  PRIVATE_SALE_CONSTANTS,
} from './tax-constants'

const roundCents = (value: number): number => Math.round(value * 100) / 100
const roundRate = (value: number): number => Math.round(value * 1000000) / 1000000

const MONTHS_PER_YEAR = 12 * PRIVATE_SALE_CONSTANTS.HOLDING_PERIOD_YEARS
const BASE_ABGELTUNGSTEUER_RATE = 0.25
const SOLI_SURCHARGE_RATE = 0.055

export type HoldingPeriodStatus = 'tax_free_after_one_year' | 'within_holding_period' | 'not_applicable'

export interface GoldEtcTaxInput {
  /** Purchase cost (Anschaffungskosten) in EUR */
  purchaseCost: number
  /** Sale proceeds (Verkaufserlös) in EUR */
  saleProceeds: number
  /** Holding period in months (Haltedauer in Monaten) */
  holdingMonths: number
  /** Personal income tax rate as a fraction between 0 and 1 (e.g. 0.35 for 35%) */
  personalIncomeTaxRate: number
  /** Available Sparer-Pauschbetrag in EUR (default: 1000 EUR) */
  sparerPauschbetrag?: number
  /** Optional church tax rate as a fraction: 0, 0.08, or 0.09 (default: 0) */
  churchTaxRate?: number
  /** Optional tax year for § 23 EStG Freigrenze (default: current rule 1000 EUR; <= 2023 uses 600 EUR) */
  taxYear?: number
}

export interface EtcTaxResult {
  grossGain: number
  taxableGain: number
  taxAmount: number
  netProceeds: number
  netGain: number
  netReturnRate: number
  holdingPeriodStatus: HoldingPeriodStatus
  holdingPeriodLabel: string
  isTaxFree: boolean
  effectiveTaxRate: number
}

export interface PhysicalEtcTaxResult extends EtcTaxResult {
  freigrenze: number
  freigrenzeApplied: boolean
}

export interface SwapEtcTaxResult extends EtcTaxResult {
  sparerPauschbetragUsed: number
}

export interface GoldEtcTaxComparison {
  grossGain: number
  holdingMonths: number
  isOverOneYear: boolean
  physicalEtc: PhysicalEtcTaxResult
  swapEtc: SwapEtcTaxResult
  netProceedsDifference: number
  netReturnDifference: number
  taxSavingsWithPhysical: number
}

function assertNonNegativeFinite(value: number, name: string): void {
  if (!Number.isFinite(value) || value < 0) {
    throw new Error(`${name} must be a finite number of at least 0`)
  }
}

function validateInput(input: GoldEtcTaxInput): void {
  assertNonNegativeFinite(input.purchaseCost, 'purchaseCost')
  assertNonNegativeFinite(input.saleProceeds, 'saleProceeds')
  assertNonNegativeFinite(input.holdingMonths, 'holdingMonths')
  assertNonNegativeFinite(input.personalIncomeTaxRate, 'personalIncomeTaxRate')
  if (input.personalIncomeTaxRate > 1) {
    throw new Error('personalIncomeTaxRate must be between 0 and 1')
  }
  const sparerPauschbetrag = input.sparerPauschbetrag ?? FREIBETRAG_CONSTANTS.LEGACY_INDIVIDUAL
  assertNonNegativeFinite(sparerPauschbetrag, 'sparerPauschbetrag')
  const churchTaxRate = input.churchTaxRate ?? 0
  assertNonNegativeFinite(churchTaxRate, 'churchTaxRate')
  if (churchTaxRate > 0.2) {
    throw new Error('churchTaxRate must be a valid fraction (e.g. 0, 0.08, 0.09)')
  }
}

/**
 * Combined Abgeltungsteuer + SolZ (+ optional Kirchensteuer) rate under § 32d Abs. 1 EStG.
 * Without church tax, returns 0.26375 (25% + 5.5% SolZ).
 */
export function calculateAbgeltungsteuerRate(churchTaxRate = 0): number {
  if (churchTaxRate <= 0) {
    return DEFAULT_TAX_RATES.KAPITALERTRAGSTEUER
  }
  const reducedAbgeltungsteuer = BASE_ABGELTUNGSTEUER_RATE / (1 + BASE_ABGELTUNGSTEUER_RATE * churchTaxRate)
  return reducedAbgeltungsteuer * (1 + SOLI_SURCHARGE_RATE + churchTaxRate)
}

function calculateNetReturnRate(netGain: number, purchaseCost: number): number {
  if (purchaseCost <= 0) {
    return 0
  }
  return roundRate(netGain / purchaseCost)
}

function calculatePhysicalEtcTax(
  input: GoldEtcTaxInput,
  grossGain: number,
  isOverOneYear: boolean,
): PhysicalEtcTaxResult {
  const freigrenze = getPrivateSaleFreigrenze(input.taxYear)
  if (isOverOneYear) {
    const netProceeds = roundCents(input.saleProceeds)
    const netGain = roundCents(netProceeds - input.purchaseCost)
    return {
      grossGain,
      taxableGain: 0,
      taxAmount: 0,
      netProceeds,
      netGain,
      netReturnRate: calculateNetReturnRate(netGain, input.purchaseCost),
      holdingPeriodStatus: 'tax_free_after_one_year',
      holdingPeriodLabel: 'Steuerfrei (> 12 Monate Haltefrist, § 23 EStG)',
      isTaxFree: true,
      effectiveTaxRate: 0,
      freigrenze,
      freigrenzeApplied: false,
    }
  }

  const positiveGain = Math.max(0, grossGain)
  const freigrenzeApplied = positiveGain > 0 && positiveGain < freigrenze
  const taxableGain = freigrenzeApplied ? 0 : roundCents(positiveGain)
  const taxAmount = roundCents(taxableGain * input.personalIncomeTaxRate)
  const netProceeds = roundCents(input.saleProceeds - taxAmount)
  const netGain = roundCents(netProceeds - input.purchaseCost)

  return {
    grossGain,
    taxableGain,
    taxAmount,
    netProceeds,
    netGain,
    netReturnRate: calculateNetReturnRate(netGain, input.purchaseCost),
    holdingPeriodStatus: 'within_holding_period',
    holdingPeriodLabel: 'Steuerpflichtig innerhalb 12 Monate (§ 23 EStG)',
    isTaxFree: taxAmount === 0,
    effectiveTaxRate: taxableGain > 0 ? input.personalIncomeTaxRate : 0,
    freigrenze,
    freigrenzeApplied,
  }
}

function calculateSwapEtcTax(
  input: GoldEtcTaxInput,
  grossGain: number,
): SwapEtcTaxResult {
  const sparerPauschbetrag = input.sparerPauschbetrag ?? FREIBETRAG_CONSTANTS.LEGACY_INDIVIDUAL
  const abgeltungRate = calculateAbgeltungsteuerRate(input.churchTaxRate ?? 0)
  const positiveGain = Math.max(0, grossGain)
  const sparerPauschbetragUsed = roundCents(Math.min(positiveGain, sparerPauschbetrag))
  const taxableGain = roundCents(Math.max(0, positiveGain - sparerPauschbetrag))
  const taxAmount = roundCents(taxableGain * abgeltungRate)
  const netProceeds = roundCents(input.saleProceeds - taxAmount)
  const netGain = roundCents(netProceeds - input.purchaseCost)

  return {
    grossGain,
    taxableGain,
    taxAmount,
    netProceeds,
    netGain,
    netReturnRate: calculateNetReturnRate(netGain, input.purchaseCost),
    holdingPeriodStatus: 'not_applicable',
    holdingPeriodLabel: 'Keine Haltefrist – Abgeltungsteuer (§ 20 EStG)',
    isTaxFree: taxAmount === 0,
    effectiveTaxRate: taxableGain > 0 ? roundRate(abgeltungRate) : 0,
    sparerPauschbetragUsed,
  }
}

/**
 * Compare German tax treatment of physical-delivery gold ETCs vs. swap-based/non-physical ETCs.
 */
export function compareGoldEtcTax(input: GoldEtcTaxInput): GoldEtcTaxComparison {
  validateInput(input)
  const grossGain = roundCents(input.saleProceeds - input.purchaseCost)
  const isOverOneYear = input.holdingMonths > MONTHS_PER_YEAR
  const physicalEtc = calculatePhysicalEtcTax(input, grossGain, isOverOneYear)
  const swapEtc = calculateSwapEtcTax(input, grossGain)

  return {
    grossGain,
    holdingMonths: input.holdingMonths,
    isOverOneYear,
    physicalEtc,
    swapEtc,
    netProceedsDifference: roundCents(physicalEtc.netProceeds - swapEtc.netProceeds),
    netReturnDifference: roundRate(physicalEtc.netReturnRate - swapEtc.netReturnRate),
    taxSavingsWithPhysical: roundCents(swapEtc.taxAmount - physicalEtc.taxAmount),
  }
}
