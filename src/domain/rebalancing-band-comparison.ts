import { DEFAULT_TAX_RATES, FREIBETRAG_CONSTANTS } from './tax-constants'

export interface RebalancingBandInput {
  initialPortfolio: number
  targetEquityWeight: number
  equityAnnualReturn: number
  bondAnnualReturn: number
  horizonYears: number
  absoluteBandPercent: number
  relativeBandPercent: number
  annualSparerPauschbetrag: number
  equityTeilfreistellung: number
  taxRate?: number
}

export interface RebalancingStrategyResult {
  strategy: 'calendar' | 'drift_band'
  label: string
  rebalanceCount: number
  totalRealizedGainsTax: number
  grossEndValue: number
  finalLiquidationTax: number
  netEndValue: number
}

export interface RebalancingBandComparisonResult {
  thresholdPercent: number
  calendar: RebalancingStrategyResult
  driftBand: RebalancingStrategyResult
  taxDragSaved: number
  netWealthAdvantageDriftBand: number
}

export function createDefaultRebalancingBandInput(): RebalancingBandInput {
  return {
    initialPortfolio: 100_000,
    targetEquityWeight: 0.7,
    equityAnnualReturn: 0.075,
    bondAnnualReturn: 0.025,
    horizonYears: 20,
    absoluteBandPercent: 5,
    relativeBandPercent: 25,
    annualSparerPauschbetrag: FREIBETRAG_CONSTANTS.LEGACY_INDIVIDUAL,
    equityTeilfreistellung: 0.3,
    taxRate: DEFAULT_TAX_RATES.KAPITALERTRAGSTEUER,
  }
}

interface AssetSlice {
  value: number
  costBasis: number
  teilfreistellung: number
}

function sellWithTax(slice: AssetSlice, sellAmount: number, remainingFreibetrag: number, taxRate: number): {
  tax: number
  usedFreibetrag: number
} {
  if (sellAmount <= 0 || slice.value <= 0) return { tax: 0, usedFreibetrag: 0 }
  const sellFraction = Math.min(1, sellAmount / slice.value)
  const soldBasis = slice.costBasis * sellFraction
  const gain = Math.max(0, sellAmount - soldBasis)
  const taxableGain = gain * (1 - slice.teilfreistellung)
  const usedFreibetrag = Math.min(remainingFreibetrag, taxableGain)
  const tax = Math.max(0, taxableGain - usedFreibetrag) * taxRate

  slice.value = Math.max(0, slice.value - sellAmount)
  slice.costBasis = Math.max(0, slice.costBasis - soldBasis)
  return { tax, usedFreibetrag }
}

function executeRebalance(
  equity: AssetSlice,
  bonds: AssetSlice,
  targetEquityWeight: number,
  freibetrag: number,
  taxRate: number,
): number {
  const total = equity.value + bonds.value
  const targetEquity = total * targetEquityWeight
  const diff = equity.value - targetEquity

  if (diff > 0) {
    const { tax } = sellWithTax(equity, diff, freibetrag, taxRate)
    const netProceeds = Math.max(0, diff - tax)
    bonds.value += netProceeds
    bonds.costBasis += netProceeds
    return tax
  }
  const { tax } = sellWithTax(bonds, -diff, freibetrag, taxRate)
  const netProceeds = Math.max(0, -diff - tax)
  equity.value += netProceeds
  equity.costBasis += netProceeds
  return tax
}

function simulateStrategy(
  input: RebalancingBandInput,
  strategy: 'calendar' | 'drift_band',
  threshold: number,
  taxRate: number,
): RebalancingStrategyResult {
  const years = Math.min(40, Math.max(1, Math.floor(input.horizonYears)))
  const targetEq = Math.min(0.95, Math.max(0.05, input.targetEquityWeight))
  const equity: AssetSlice = {
    value: input.initialPortfolio * targetEq,
    costBasis: input.initialPortfolio * targetEq,
    teilfreistellung: input.equityTeilfreistellung,
  }
  const bonds: AssetSlice = {
    value: input.initialPortfolio * (1 - targetEq),
    costBasis: input.initialPortfolio * (1 - targetEq),
    teilfreistellung: 0,
  }

  let rebalanceCount = 0
  let totalTax = 0

  for (let y = 0; y < years; y++) {
    equity.value *= 1 + input.equityAnnualReturn
    bonds.value *= 1 + input.bondAnnualReturn
    const total = equity.value + bonds.value
    const drift = total > 0 ? Math.abs(equity.value / total - targetEq) : 0

    if (strategy === 'calendar' || drift >= threshold) {
      rebalanceCount++
      totalTax += executeRebalance(equity, bonds, targetEq, input.annualSparerPauschbetrag, taxRate)
    }
  }

  const grossEndValue = equity.value + bonds.value
  const eqGain = Math.max(0, equity.value - equity.costBasis) * (1 - equity.teilfreistellung)
  const bondGain = Math.max(0, bonds.value - bonds.costBasis)
  const finalTax = Math.max(0, eqGain + bondGain - input.annualSparerPauschbetrag) * taxRate

  return {
    strategy,
    label: strategy === 'calendar' ? 'Jährliches Rebalancing (Kalender)' : 'Toleranzband-Rebalancing (5%/25%)',
    rebalanceCount,
    totalRealizedGainsTax: totalTax,
    grossEndValue,
    finalLiquidationTax: finalTax,
    netEndValue: grossEndValue - finalTax,
  }
}

export function calculateRebalancingBandComparison(input: RebalancingBandInput): RebalancingBandComparisonResult {
  const taxRate = input.taxRate ?? DEFAULT_TAX_RATES.KAPITALERTRAGSTEUER
  const targetEq = Math.min(0.95, Math.max(0.05, input.targetEquityWeight))
  const threshold = Math.min(
    Math.max(0.005, input.absoluteBandPercent / 100),
    targetEq * Math.max(0.01, input.relativeBandPercent / 100),
  )

  const calendar = simulateStrategy(input, 'calendar', threshold, taxRate)
  const driftBand = simulateStrategy(input, 'drift_band', threshold, taxRate)

  return {
    thresholdPercent: threshold * 100,
    calendar,
    driftBand,
    taxDragSaved: calendar.totalRealizedGainsTax - driftBand.totalRealizedGainsTax,
    netWealthAdvantageDriftBand: driftBand.netEndValue - calendar.netEndValue,
  }
}
