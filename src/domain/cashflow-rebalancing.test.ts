import { describe, expect, it } from 'vitest'
import {
  calculateCashflowAllocation,
  simulateCashflowRebalancing,
  type CashflowRebalancingAssetInput,
} from './cashflow-rebalancing'

const SAMPLE_ASSETS: CashflowRebalancingAssetInput[] = [
  {
    id: 'equity',
    name: 'Aktien-ETF',
    initialValue: 10000,
    initialCostBasis: 8000,
    targetWeight: 0.7,
    annualReturn: 0.08,
    teilfreistellung: 0.3,
  },
  {
    id: 'bond',
    name: 'Anleihen-ETF',
    initialValue: 10000,
    initialCostBasis: 10000,
    targetWeight: 0.3,
    annualReturn: 0.03,
    teilfreistellung: 0,
  },
]

describe('cashflow-rebalancing', () => {
  it('converges toward target weights without triggering sell tax events', () => {
    const result = simulateCashflowRebalancing({
      assets: SAMPLE_ASSETS,
      monthlyContribution: 1000,
      years: 5,
      annualFreibetrag: 0,
    })

    // Initial weights are 50% / 50% (target 70% / 30%) -> drift starts at 20 pp
    expect(result.cashflowRebalancing.sellEventsCount).toBe(0)
    expect(result.cashflowRebalancing.totalTaxesPaid).toBe(0)
    expect(result.cashflowRebalancing.finalDriftPercent).toBeLessThan(0.5)
  })

  it('saves Abgeltungsteuer compared to annual sell-and-buy rebalancing', () => {
    const result = simulateCashflowRebalancing({
      assets: [
        {
          id: 'equity',
          name: 'Aktien-ETF',
          initialValue: 40000,
          initialCostBasis: 25000,
          targetWeight: 0.6,
          annualReturn: 0.08,
          teilfreistellung: 0.3,
        },
        {
          id: 'bond',
          name: 'Anleihen-ETF',
          initialValue: 10000,
          initialCostBasis: 10000,
          targetWeight: 0.4,
          annualReturn: 0.02,
          teilfreistellung: 0,
        },
      ],
      monthlyContribution: 800,
      years: 10,
      annualFreibetrag: 0,
    })

    expect(result.sellAndBuyRebalancing.sellEventsCount).toBeGreaterThan(0)
    expect(result.sellAndBuyRebalancing.totalTaxesPaid).toBeGreaterThan(0)
    expect(result.cashflowRebalancing.totalTaxesPaid).toBe(0)
    expect(result.taxSaved).toBeCloseTo(result.sellAndBuyRebalancing.totalTaxesPaid, 6)
    expect(result.finalValueAdvantage).toBeGreaterThan(0)
    expect(result.cashflowRebalancing.finalPortfolioValue).toBeGreaterThan(
      result.sellAndBuyRebalancing.finalPortfolioValue,
    )
  })

  it('respects Teilfreistellung and annual Sparer-Pauschbetrag in sell-and-buy calculation', () => {
    const withoutFreibetrag = simulateCashflowRebalancing({
      assets: SAMPLE_ASSETS,
      monthlyContribution: 500,
      years: 5,
      annualFreibetrag: 0,
    })
    const withFreibetrag = simulateCashflowRebalancing({
      assets: SAMPLE_ASSETS,
      monthlyContribution: 500,
      years: 5,
      annualFreibetrag: 1000,
    })

    expect(withFreibetrag.sellAndBuyRebalancing.totalTaxesPaid).toBeLessThan(
      withoutFreibetrag.sellAndBuyRebalancing.totalTaxesPaid,
    )
  })

  it('computes next-month allocation split directing contribution to underweight asset', () => {
    // 8,000 EUR equity vs 2,000 EUR bond, target 60% / 40%
    // With 500 EUR contribution -> total 10,500 -> target bond 4,200 (deficit 2,200 > 500)
    // Entire 500 EUR should go to bond
    const split = calculateCashflowAllocation([8000, 2000], [0.6, 0.4], 500)
    expect(split[0]).toBeCloseTo(0, 6)
    expect(split[1]).toBeCloseTo(500, 6)

    const result = simulateCashflowRebalancing({
      assets: [
        { ...SAMPLE_ASSETS[0], initialValue: 8000, targetWeight: 0.6 },
        { ...SAMPLE_ASSETS[1], initialValue: 2000, targetWeight: 0.4 },
      ],
      monthlyContribution: 500,
      years: 0,
    })

    expect(result.nextContributionAllocation).toHaveLength(2)
    expect(result.nextContributionAllocation[0].recommendedAmount).toBeCloseTo(0, 6)
    expect(result.nextContributionAllocation[1].recommendedAmount).toBeCloseTo(500, 6)
    expect(result.nextContributionAllocation[1].recommendedSharePercent).toBeCloseTo(100, 6)
  })

  it('splits excess contribution by target weights once all deficits are closed', () => {
    // 6,000 EUR equity (60%), 4,000 EUR bond (40%) -> already on target
    const split = calculateCashflowAllocation([6000, 4000], [0.6, 0.4], 1000)
    expect(split[0]).toBeCloseTo(600, 6)
    expect(split[1]).toBeCloseTo(400, 6)
  })

  it('handles zero monthly contribution without errors', () => {
    const result = simulateCashflowRebalancing({
      assets: SAMPLE_ASSETS,
      monthlyContribution: 0,
      years: 3,
    })

    expect(result.cashflowRebalancing.totalContributions).toBe(0)
    expect(result.nextContributionAllocation.every(item => item.recommendedAmount === 0)).toBe(true)
  })

  it('throws when assets are empty or target weights sum to zero', () => {
    expect(() =>
      simulateCashflowRebalancing({
        assets: [],
        monthlyContribution: 500,
        years: 5,
      }),
    ).toThrow()

    expect(() =>
      simulateCashflowRebalancing({
        assets: [{ ...SAMPLE_ASSETS[0], targetWeight: 0 }],
        monthlyContribution: 500,
        years: 5,
      }),
    ).toThrow()
  })
})
