import { describe, expect, it } from 'vitest'
import { simulateBridgePhase, type BridgePhaseInput } from './bridge-phase'

const BASE_INPUT: BridgePhaseInput = {
  startingPortfolio: 600000,
  earlyRetirementAge: 58,
  pensionOnsetAge: 67,
  endAge: 90,
  expectedReturnPercent: 5,
  monthlyNetSpending: 2500,
  monthlyVoluntaryGkvPv: 450,
  monthlyNetStatutoryPension: 1500,
  gainsTaxRatePercent: 26.375,
}

describe('simulateBridgePhase', () => {
  it('models higher bridge-phase withdrawals and lower post-pension withdrawals', () => {
    const result = simulateBridgePhase(BASE_INPUT)

    expect(result.bridgeYears).toBe(9)
    expect(result.bridgeAnnualWithdrawal).toBe((2500 + 450) * 12)
    expect(result.postPensionAnnualWithdrawal).toBe((2500 - 1500) * 12)
    expect(result.yearlyBreakdown).toHaveLength(32)

    const firstBridgeYear = result.yearlyBreakdown[0]
    expect(firstBridgeYear.age).toBe(58)
    expect(firstBridgeYear.phase).toBe('bridge')
    expect(firstBridgeYear.targetWithdrawal).toBe(35400)
    expect(firstBridgeYear.gkvPvCost).toBe(5400)
    expect(firstBridgeYear.pensionIncome).toBe(0)

    const firstPensionYear = result.yearlyBreakdown[9]
    expect(firstPensionYear.age).toBe(67)
    expect(firstPensionYear.phase).toBe('post_pension')
    expect(firstPensionYear.targetWithdrawal).toBe(12000)
    expect(firstPensionYear.gkvPvCost).toBe(0)
    expect(firstPensionYear.pensionIncome).toBe(18000)
    expect(result.portfolioAtPensionOnset).toBe(firstPensionYear.startPortfolio)
  })

  it('reports full-horizon survival when portfolio covers both phases', () => {
    const result = simulateBridgePhase(BASE_INPUT)

    expect(result.survivedFullHorizon).toBe(true)
    expect(result.depletionAge).toBeNull()
    expect(result.portfolioAtPensionOnset).toBeGreaterThan(0)
    expect(result.finalPortfolioAtEndAge).toBeGreaterThan(0)
  })

  it('detects early depletion when starting portfolio is too small', () => {
    const result = simulateBridgePhase({
      ...BASE_INPUT,
      startingPortfolio: 220000,
    })

    expect(result.survivedFullHorizon).toBe(false)
    expect(result.depletionAge).not.toBeNull()
    expect(result.depletionAge).toBeGreaterThanOrEqual(58)
    expect(result.depletionAge).toBeLessThan(67)
    expect(result.finalPortfolioAtEndAge).toBe(0)

    const depletedYear = result.yearlyBreakdown.find(entry => entry.age === result.depletionAge)
    expect(depletedYear?.endPortfolio).toBe(0)
    expect(depletedYear?.shortfall).toBeGreaterThan(0)
  })

  it('reduces net returns according to gainsTaxRatePercent', () => {
    const untaxed = simulateBridgePhase({ ...BASE_INPUT, gainsTaxRatePercent: 0 })
    const taxed = simulateBridgePhase({ ...BASE_INPUT, gainsTaxRatePercent: 26.375 })

    expect(taxed.portfolioAtPensionOnset).toBeLessThan(untaxed.portfolioAtPensionOnset)
    expect(taxed.finalPortfolioAtEndAge).toBeLessThan(untaxed.finalPortfolioAtEndAge)
    expect(untaxed.yearlyBreakdown[0].taxAmount).toBe(0)
    expect(taxed.yearlyBreakdown[0].taxAmount).toBeGreaterThan(0)
  })

  it('handles zero bridge years when earlyRetirementAge equals pensionOnsetAge', () => {
    const result = simulateBridgePhase({
      ...BASE_INPUT,
      earlyRetirementAge: 67,
      pensionOnsetAge: 67,
    })

    expect(result.bridgeYears).toBe(0)
    expect(result.portfolioAtPensionOnset).toBe(600000)
    expect(result.yearlyBreakdown).toHaveLength(23)
    expect(result.yearlyBreakdown[0].phase).toBe('post_pension')
  })

  it('handles pensionOnsetAge equal to endAge', () => {
    const result = simulateBridgePhase({
      ...BASE_INPUT,
      earlyRetirementAge: 60,
      pensionOnsetAge: 67,
      endAge: 67,
    })

    expect(result.bridgeYears).toBe(7)
    expect(result.yearlyBreakdown).toHaveLength(7)
    expect(result.portfolioAtPensionOnset).toBe(result.finalPortfolioAtEndAge)
  })

  it('caps post-pension withdrawal at zero when statutory pension covers spending', () => {
    const result = simulateBridgePhase({
      ...BASE_INPUT,
      monthlyNetSpending: 1500,
      monthlyNetStatutoryPension: 1800,
    })

    expect(result.postPensionAnnualWithdrawal).toBe(0)
    expect(result.yearlyBreakdown[9].targetWithdrawal).toBe(0)
  })

  it('depletes immediately at earlyRetirementAge when startingPortfolio is zero and spending is positive', () => {
    const result = simulateBridgePhase({
      ...BASE_INPUT,
      startingPortfolio: 0,
    })

    expect(result.survivedFullHorizon).toBe(false)
    expect(result.depletionAge).toBe(58)
    expect(result.finalPortfolioAtEndAge).toBe(0)
  })

  it('throws on invalid age ordering or out-of-range rates', () => {
    expect(() =>
      simulateBridgePhase({ ...BASE_INPUT, earlyRetirementAge: 68, pensionOnsetAge: 67 }),
    ).toThrow()
    expect(() =>
      simulateBridgePhase({ ...BASE_INPUT, pensionOnsetAge: 91, endAge: 90 }),
    ).toThrow()
    expect(() =>
      simulateBridgePhase({ ...BASE_INPUT, gainsTaxRatePercent: 105 }),
    ).toThrow()
    expect(() =>
      simulateBridgePhase({ ...BASE_INPUT, startingPortfolio: -100 }),
    ).toThrow()
  })
})
