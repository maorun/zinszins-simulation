import { describe, expect, it } from 'vitest'
import {
  calculatePkvEntlastungComparison,
  createDefaultPkvEntlastungInput,
} from './pkv-entlastung'

describe('pkv-entlastung', () => {
  it('caps employer subsidy at remainingEmployerSubsidyCap', () => {
    const base = createDefaultPkvEntlastungInput()
    const result = calculatePkvEntlastungComparison({
      ...base,
      monthlyBetPremium: 400,
      isEmployee: true,
      remainingEmployerSubsidyCap: 120,
    })

    expect(result.monthlyEmployerSubsidy).toBe(120)
  })

  it('gives zero employer subsidy when not an employee', () => {
    const base = createDefaultPkvEntlastungInput()
    const result = calculatePkvEntlastungComparison({
      ...base,
      isEmployee: false,
    })

    expect(result.monthlyEmployerSubsidy).toBe(0)
    expect(result.netMonthlyOutOfPocket).toBeGreaterThan(
      calculatePkvEntlastungComparison({ ...base, isEmployee: true }).netMonthlyOutOfPocket,
    )
  })

  it('calculates § 10 Abs. 1 Nr. 3 EStG tax deductibility correctly', () => {
    const base = createDefaultPkvEntlastungInput()
    const result = calculatePkvEntlastungComparison({
      ...base,
      monthlyBetPremium: 200,
      isEmployee: false,
      taxDeductibleShare: 0.8,
      workingMarginalTaxRate: 0.4,
    })

    // 200 * 0.8 * 0.4 = 64 EUR tax savings -> 136 EUR net out-of-pocket
    expect(result.monthlyTaxSavingsWorking).toBe(64)
    expect(result.netMonthlyOutOfPocket).toBe(136)
  })

  it('computes breakeven age when ETF depletes before horizon', () => {
    const base = createDefaultPkvEntlastungInput()
    const result = calculatePkvEntlastungComparison({
      ...base,
      currentAge: 55,
      retirementAge: 67,
      horizonAge: 92,
      monthlyBetPremium: 150,
      monthlyRetirementRelief: 700,
      etfReturnRate: 0.03,
    })

    expect(result.breakevenAge).not.toBeNull()
    expect(result.breakevenAge!).toBeGreaterThan(67)
    expect(result.breakevenAge!).toBeLessThanOrEqual(92)
    expect(result.recommendedOption).toBe('bet')
  })

  it('favors ETF when employer cap is exhausted and ETF return is high', () => {
    const base = createDefaultPkvEntlastungInput()
    const result = calculatePkvEntlastungComparison({
      ...base,
      currentAge: 30,
      retirementAge: 67,
      horizonAge: 85,
      monthlyBetPremium: 300,
      isEmployee: false,
      monthlyRetirementRelief: 400,
      etfReturnRate: 0.08,
    })

    expect(result.breakevenAge).toBeNull()
    expect(result.recommendedOption).toBe('etf')
    expect(result.betAdvantageAtHorizon).toBeLessThan(0)
  })
})
