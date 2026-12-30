/**
 * Cash-flow Rebalancing for Monthly Savings Plans
 *
 * Compares two portfolio rebalancing strategies under German tax law:
 * 1. Cash-flow rebalancing: Redirects monthly savings contributions toward
 *    underweight asset classes to restore target weights without triggering
 *    capital gains tax from selling overweight positions.
 * 2. Sell-and-buy rebalancing: Invests monthly contributions according to target
 *    weights and rebalances annually by selling overweight positions, which
 *    triggers German Abgeltungsteuer (26.375%) with Teilfreistellung and
 *    optional Sparer-Pauschbetrag.
 */

import { DEFAULT_TAX_RATES } from './tax-constants'

export interface CashflowRebalancingAssetInput {
  id: string
  name: string
  /** Current portfolio value in EUR */
  initialValue: number
  /** Cost basis (Anschaffungskosten) in EUR; defaults to initialValue */
  initialCostBasis?: number
  /** Target portfolio weight as fraction (0..1) */
  targetWeight: number
  /** Expected annual return as fraction (e.g. 0.07 for 7%) */
  annualReturn: number
  /** German Teilfreistellungsquote as fraction (e.g. 0.3 for 30% equity ETF exemption) */
  teilfreistellung: number
}

export interface CashflowRebalancingInput {
  assets: CashflowRebalancingAssetInput[]
  /** Monthly savings contribution in EUR */
  monthlyContribution: number
  /** Simulation horizon in years */
  years: number
  /** Capital gains tax rate including SolZ (default: 0.26375) */
  kapitalertragsteuerRate?: number
  /** Annual Sparer-Pauschbetrag available for sell-and-buy rebalancing in EUR */
  annualFreibetrag?: number
}

export interface AssetFinalState {
  assetId: string
  assetName: string
  finalValue: number
  finalWeightPercent: number
  targetWeightPercent: number
  driftPercent: number
}

export interface StrategySimulationSummary {
  finalPortfolioValue: number
  totalContributions: number
  totalTaxesPaid: number
  sellEventsCount: number
  /** Maximum absolute deviation from target weights in percentage points */
  finalDriftPercent: number
  assets: AssetFinalState[]
}

export interface NextContributionAllocationItem {
  assetId: string
  assetName: string
  currentValue: number
  currentWeightPercent: number
  targetWeightPercent: number
  recommendedAmount: number
  recommendedSharePercent: number
}

export interface CashflowRebalancingResult {
  cashflowRebalancing: StrategySimulationSummary
  sellAndBuyRebalancing: StrategySimulationSummary
  /** Taxes saved by avoiding sell events through cash-flow rebalancing */
  taxSaved: number
  /** Final portfolio value advantage of cash-flow rebalancing over sell-and-buy */
  finalValueAdvantage: number
  /** Monthly allocation recommendation for the next contribution under cash-flow rebalancing */
  nextContributionAllocation: NextContributionAllocationItem[]
}

interface HoldingState {
  id: string
  name: string
  value: number
  costBasis: number
  monthlyRate: number
  teilfreistellung: number
}

function sumNumbers(values: number[]): number {
  return values.reduce((sum, val) => sum + val, 0)
}

function normalizeTargetWeights(assets: CashflowRebalancingAssetInput[]): number[] {
  if (assets.length === 0) {
    throw new Error('Mindestens eine Anlageklasse erforderlich')
  }
  const rawWeights = assets.map(asset => Math.max(0, asset.targetWeight))
  const totalWeight = sumNumbers(rawWeights)
  if (totalWeight <= 0) {
    throw new Error('Summe der Zielgewichtungen muss größer als 0 sein')
  }
  return rawWeights.map(weight => weight / totalWeight)
}

function createHoldings(assets: CashflowRebalancingAssetInput[]): HoldingState[] {
  return assets.map(asset => ({
    id: asset.id,
    name: asset.name,
    value: Math.max(0, asset.initialValue),
    costBasis: Math.max(0, asset.initialCostBasis ?? asset.initialValue),
    monthlyRate: Math.pow(1 + asset.annualReturn, 1 / 12) - 1,
    teilfreistellung: Math.min(1, Math.max(0, asset.teilfreistellung)),
  }))
}

/**
 * Calculates how a single monthly contribution should be split across assets
 * to move the portfolio as close as possible to target weights without selling.
 */
export function calculateCashflowAllocation(
  currentValues: number[],
  targetWeights: number[],
  contribution: number,
): number[] {
  if (contribution <= 0) {
    return currentValues.map(() => 0)
  }
  const totalAfter = sumNumbers(currentValues) + contribution
  const deficits = currentValues.map((value, idx) => Math.max(0, targetWeights[idx] * totalAfter - value))
  const totalDeficit = sumNumbers(deficits)

  if (totalDeficit <= 0) {
    return targetWeights.map(weight => contribution * weight)
  }
  if (contribution <= totalDeficit) {
    return deficits.map(deficit => contribution * (deficit / totalDeficit))
  }
  const surplus = contribution - totalDeficit
  return deficits.map((deficit, idx) => deficit + surplus * targetWeights[idx])
}

function calculateMaxDriftPercent(values: number[], targetWeights: number[]): number {
  const total = sumNumbers(values)
  if (total <= 0) {
    return 0
  }
  const maxDiff = Math.max(...values.map((val, idx) => Math.abs(val / total - targetWeights[idx])))
  return maxDiff * 100
}

function applyMonthlyGrowth(holdings: HoldingState[]): void {
  for (const holding of holdings) {
    holding.value *= 1 + holding.monthlyRate
  }
}

function applyContributions(holdings: HoldingState[], contributions: number[]): void {
  holdings.forEach((holding, idx) => {
    const amount = contributions[idx]
    holding.value += amount
    holding.costBasis += amount
  })
}

function sellOverweightHoldings(
  holdings: HoldingState[],
  targetWeights: number[],
  totalValue: number,
): { totalProceeds: number; totalTaxableGain: number; sellEvents: number } {
  let totalProceeds = 0
  let totalTaxableGain = 0
  let sellEvents = 0

  holdings.forEach((holding, idx) => {
    const targetVal = totalValue * targetWeights[idx]
    if (holding.value <= targetVal) {
      return
    }
    const sellAmount = holding.value - targetVal
    const soldCostBasis = holding.value > 0 ? holding.costBasis * (sellAmount / holding.value) : 0
    const realizedGain = Math.max(0, sellAmount - soldCostBasis)
    totalTaxableGain += realizedGain * (1 - holding.teilfreistellung)
    totalProceeds += sellAmount
    holding.value -= sellAmount
    holding.costBasis -= soldCostBasis
    if (sellAmount > 0.01) {
      sellEvents += 1
    }
  })

  return { totalProceeds, totalTaxableGain, sellEvents }
}

function performAnnualSellAndBuyRebalance(
  holdings: HoldingState[],
  targetWeights: number[],
  taxRate: number,
  annualFreibetrag: number,
): { yearTax: number; sellEvents: number } {
  const totalValue = sumNumbers(holdings.map(h => h.value))
  if (totalValue <= 0) {
    return { yearTax: 0, sellEvents: 0 }
  }

  const { totalProceeds, totalTaxableGain, sellEvents } = sellOverweightHoldings(
    holdings,
    targetWeights,
    totalValue,
  )
  const taxableAfterFreibetrag = Math.max(0, totalTaxableGain - annualFreibetrag)
  const yearTax = taxableAfterFreibetrag * taxRate
  const netProceeds = Math.max(0, totalProceeds - yearTax)

  const deficits = holdings.map((h, idx) => Math.max(0, totalValue * targetWeights[idx] - h.value))
  const totalDeficit = sumNumbers(deficits)
  if (totalDeficit > 0 && netProceeds > 0) {
    holdings.forEach((holding, idx) => {
      const buyAmount = netProceeds * (deficits[idx] / totalDeficit)
      holding.value += buyAmount
      holding.costBasis += buyAmount
    })
  }

  return { yearTax, sellEvents }
}

function buildStrategySummary(
  holdings: HoldingState[],
  targetWeights: number[],
  totalContributions: number,
  totalTaxesPaid: number,
  sellEventsCount: number,
): StrategySimulationSummary {
  const values = holdings.map(h => h.value)
  const finalPortfolioValue = sumNumbers(values)
  const finalDriftPercent = calculateMaxDriftPercent(values, targetWeights)

  const assets: AssetFinalState[] = holdings.map((holding, idx) => {
    const finalWeightPercent = finalPortfolioValue > 0 ? (holding.value / finalPortfolioValue) * 100 : 0
    const targetWeightPercent = targetWeights[idx] * 100
    return {
      assetId: holding.id,
      assetName: holding.name,
      finalValue: holding.value,
      finalWeightPercent,
      targetWeightPercent,
      driftPercent: finalWeightPercent - targetWeightPercent,
    }
  })

  return {
    finalPortfolioValue,
    totalContributions,
    totalTaxesPaid,
    sellEventsCount,
    finalDriftPercent,
    assets,
  }
}

function simulateCashflowStrategy(
  assets: CashflowRebalancingAssetInput[],
  targetWeights: number[],
  monthlyContribution: number,
  totalMonths: number,
): { summary: StrategySimulationSummary; finalValues: number[] } {
  const holdings = createHoldings(assets)
  for (let month = 1; month <= totalMonths; month++) {
    applyMonthlyGrowth(holdings)
    const values = holdings.map(h => h.value)
    const split = calculateCashflowAllocation(values, targetWeights, monthlyContribution)
    applyContributions(holdings, split)
  }
  const summary = buildStrategySummary(holdings, targetWeights, monthlyContribution * totalMonths, 0, 0)
  return { summary, finalValues: holdings.map(h => h.value) }
}

function simulateSellAndBuyStrategy(
  assets: CashflowRebalancingAssetInput[],
  targetWeights: number[],
  monthlyContribution: number,
  totalMonths: number,
  taxRate: number,
  annualFreibetrag: number,
): StrategySimulationSummary {
  const holdings = createHoldings(assets)
  const fixedSplit = targetWeights.map(w => monthlyContribution * w)
  let totalTaxesPaid = 0
  let sellEventsCount = 0

  for (let month = 1; month <= totalMonths; month++) {
    applyMonthlyGrowth(holdings)
    applyContributions(holdings, fixedSplit)
    if (month % 12 === 0) {
      const rebalance = performAnnualSellAndBuyRebalance(holdings, targetWeights, taxRate, annualFreibetrag)
      totalTaxesPaid += rebalance.yearTax
      sellEventsCount += rebalance.sellEvents
    }
  }

  return buildStrategySummary(holdings, targetWeights, monthlyContribution * totalMonths, totalTaxesPaid, sellEventsCount)
}

function buildNextContributionAllocation(
  assets: CashflowRebalancingAssetInput[],
  finalValues: number[],
  targetWeights: number[],
  monthlyContribution: number,
): NextContributionAllocationItem[] {
  const totalValue = sumNumbers(finalValues)
  const amounts = calculateCashflowAllocation(finalValues, targetWeights, monthlyContribution)
  const totalRecommended = sumNumbers(amounts)

  return assets.map((asset, idx) => ({
    assetId: asset.id,
    assetName: asset.name,
    currentValue: finalValues[idx],
    currentWeightPercent: totalValue > 0 ? (finalValues[idx] / totalValue) * 100 : 0,
    targetWeightPercent: targetWeights[idx] * 100,
    recommendedAmount: amounts[idx],
    recommendedSharePercent: totalRecommended > 0 ? (amounts[idx] / totalRecommended) * 100 : targetWeights[idx] * 100,
  }))
}

/**
 * Simulates and compares cash-flow rebalancing against annual sell-and-buy
 * rebalancing for a multi-asset monthly savings plan.
 */
export function simulateCashflowRebalancing(input: CashflowRebalancingInput): CashflowRebalancingResult {
  const targetWeights = normalizeTargetWeights(input.assets)
  const monthlyContribution = Math.max(0, input.monthlyContribution)
  const years = Math.max(0, Math.round(input.years))
  const totalMonths = years * 12
  const taxRate = Math.max(0, input.kapitalertragsteuerRate ?? DEFAULT_TAX_RATES.KAPITALERTRAGSTEUER)
  const annualFreibetrag = Math.max(0, input.annualFreibetrag ?? 0)

  const cashflow = simulateCashflowStrategy(input.assets, targetWeights, monthlyContribution, totalMonths)
  const sellAndBuy = simulateSellAndBuyStrategy(
    input.assets,
    targetWeights,
    monthlyContribution,
    totalMonths,
    taxRate,
    annualFreibetrag,
  )

  const nextContributionAllocation = buildNextContributionAllocation(
    input.assets,
    cashflow.finalValues,
    targetWeights,
    monthlyContribution,
  )

  return {
    cashflowRebalancing: cashflow.summary,
    sellAndBuyRebalancing: sellAndBuy,
    taxSaved: sellAndBuy.totalTaxesPaid - cashflow.summary.totalTaxesPaid,
    finalValueAdvantage: cashflow.summary.finalPortfolioValue - sellAndBuy.finalPortfolioValue,
    nextContributionAllocation,
  }
}
