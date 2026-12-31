import { describe, expect, it } from 'vitest'
import {
  calculatePensionDeductionOffset,
  createDefaultPensionDeductionOffsetInput,
} from './pension-deduction-offset'

describe('pension-deduction-offset', () => {
  it('calculates 14.4% deduction, buy-in cost, 100% tax deduction, and net IRR for 4 years early', () => {
    const base = createDefaultPensionDeductionOffsetInput()
    const result = calculatePensionDeductionOffset(base)

    expect(result.monthsEarly).toBe(48)
    expect(result.deductionPercent).toBe(14.4)
    expect(result.monthlyGrossDeduction).toBe(288)
    expect(result.requiredGrossBuyIn).toBeGreaterThan(70_000)
    expect(result.taxSavingsOnBuyIn).toBeCloseTo(result.requiredGrossBuyIn * 0.42, 1)
    expect(result.netBuyInCost).toBeCloseTo(result.requiredGrossBuyIn * 0.58, 1)
    expect(result.grvNetIrrPercent).toBeGreaterThan(0)
  })

  it('returns zero buy-in cost when retiring at standard retirement age', () => {
    const base = createDefaultPensionDeductionOffsetInput()
    const result = calculatePensionDeductionOffset({
      ...base,
      earlyRetirementAge: 67,
      standardRetirementAge: 67,
    })

    expect(result.monthsEarly).toBe(0)
    expect(result.requiredGrossBuyIn).toBe(0)
    expect(result.netBuyInCost).toBe(0)
    expect(result.netBreakevenYears).toBeNull()
  })

  it('favors ETF when ETF return is high and life expectancy is short', () => {
    const base = createDefaultPensionDeductionOffsetInput()
    const result = calculatePensionDeductionOffset({
      ...base,
      currentAge: 50,
      earlyRetirementAge: 63,
      lifeExpectancyAge: 72,
      workingMarginalTaxRate: 0.25,
      etfAnnualReturn: 0.08,
    })

    expect(result.recommendedOption).toBe('etf')
  })
})
