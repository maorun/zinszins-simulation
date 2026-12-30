import { DEFAULT_TAX_RATES } from '@domain/tax-constants'
import { GERMAN_TAX_CONSTANTS } from '@domain/steuer'

export interface VorabpauschaleLiquidityInput {
  /** Portfolio value at the start of the year in EUR */
  portfolioValue: number
  /** Official Basiszins in percent p.a. (e.g. 2.53 for 2.53%) */
  basiszinsPercent: number
  /** Expected annual portfolio return in percent (can be negative) */
  expectedReturnPercent: number
  /** Partial exemption rate (Teilfreistellung) in percent (e.g. 30 for equity ETFs) */
  teilfreistellungPercent: number
  /** Remaining Sparer-Pauschbetrag in EUR */
  remainingSparerPauschbetrag: number
  /** Combined capital gains tax rate in percent (default 26.375%) */
  taxRatePercent: number
  /** Current cash reserve on settlement account (Verrechnungskonto) in EUR */
  currentCashReserve: number
}

export interface VorabpauschaleLiquidityResult {
  /** Theoretical base return: portfolioValue * Basiszins * 0.7 */
  basisertrag: number
  /** Actual annual gain in EUR (portfolioValue * expectedReturnPercent / 100) */
  actualGain: number
  /** Vorabpauschale before Teilfreistellung (capped at actualGain, 0 if negative return) */
  vorabpauschaleBeforeTeilfreistellung: number
  /** Taxable amount after Teilfreistellung and before Sparer-Pauschbetrag */
  taxableBeforeAllowance: number
  /** Amount of remaining Sparer-Pauschbetrag consumed */
  allowanceUsed: number
  /** Remaining taxable base after Sparer-Pauschbetrag */
  taxableAfterAllowance: number
  /** Estimated January Vorabpauschale tax debit in EUR */
  januaryTaxDebit: number
  /** Monthly cash reserve needed across 12 months in EUR */
  monthlyReserveNeeded: number
  /** Cash shortfall against current cash reserve in EUR (0 if covered) */
  shortfall: number
  /** Remaining cash surplus after January tax debit in EUR */
  cashSurplus: number
  /** Whether current cash reserve is insufficient for January tax debit */
  hasShortfall: boolean
  /** Whether Vorabpauschale was capped by lower positive return */
  isCappedByReturn: boolean
  /** Whether Vorabpauschale is 0 due to non-positive annual return */
  isZeroDueToNegativeReturn: boolean
  /** Whether remaining Sparer-Pauschbetrag fully covers the taxable Vorabpauschale */
  isCoveredByAllowance: boolean
}

export const DEFAULT_VORABPAUSCHALE_LIQUIDITY_INPUT: VorabpauschaleLiquidityInput = {
  portfolioValue: 100000,
  basiszinsPercent: 2.53,
  expectedReturnPercent: 7,
  teilfreistellungPercent: 30,
  remainingSparerPauschbetrag: 0,
  taxRatePercent: DEFAULT_TAX_RATES.KAPITALERTRAGSTEUER_PERCENT,
  currentCashReserve: 200,
}

function clampPercent(value: number): number {
  if (!Number.isFinite(value)) return 0
  return Math.min(100, Math.max(0, value))
}

function nonNegative(value: number): number {
  if (!Number.isFinite(value)) return 0
  return Math.max(0, value)
}

function computeVorabpauschaleBase(
  portfolioValue: number,
  basisertrag: number,
  expectedReturnPercent: number,
): { actualGain: number; vorabpauschale: number } {
  const safeReturn = Number.isFinite(expectedReturnPercent) ? expectedReturnPercent : 0
  const actualGain = portfolioValue * (safeReturn / 100)
  if (actualGain <= 0) {
    return { actualGain, vorabpauschale: 0 }
  }
  return { actualGain, vorabpauschale: Math.min(basisertrag, actualGain) }
}

export function calculateVorabpauschaleLiquidity(
  input: VorabpauschaleLiquidityInput,
): VorabpauschaleLiquidityResult {
  const portfolioValue = nonNegative(input.portfolioValue)
  const basiszins = nonNegative(input.basiszinsPercent) / 100
  const teilfreistellung = clampPercent(input.teilfreistellungPercent) / 100
  const allowance = nonNegative(input.remainingSparerPauschbetrag)
  const taxRate = clampPercent(input.taxRatePercent) / 100
  const cashReserve = nonNegative(input.currentCashReserve)

  const basisertrag = portfolioValue * basiszins * GERMAN_TAX_CONSTANTS.VORABPAUSCHALE_PERCENTAGE
  const { actualGain, vorabpauschale } = computeVorabpauschaleBase(
    portfolioValue,
    basisertrag,
    input.expectedReturnPercent,
  )

  const taxableBeforeAllowance = vorabpauschale * (1 - teilfreistellung)
  const allowanceUsed = Math.min(taxableBeforeAllowance, allowance)
  const taxableAfterAllowance = Math.max(0, taxableBeforeAllowance - allowance)
  const januaryTaxDebit = taxableAfterAllowance * taxRate
  const monthlyReserveNeeded = januaryTaxDebit / 12
  const shortfall = Math.max(0, januaryTaxDebit - cashReserve)
  const cashSurplus = Math.max(0, cashReserve - januaryTaxDebit)

  return {
    basisertrag,
    actualGain,
    vorabpauschaleBeforeTeilfreistellung: vorabpauschale,
    taxableBeforeAllowance,
    allowanceUsed,
    taxableAfterAllowance,
    januaryTaxDebit,
    monthlyReserveNeeded,
    shortfall,
    cashSurplus,
    hasShortfall: shortfall > 0,
    isCappedByReturn: actualGain > 0 && actualGain < basisertrag,
    isZeroDueToNegativeReturn: actualGain <= 0 && basisertrag > 0,
    isCoveredByAllowance: taxableBeforeAllowance > 0 && taxableAfterAllowance === 0,
  }
}
