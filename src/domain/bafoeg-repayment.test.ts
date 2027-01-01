import { describe, expect, it } from 'vitest'
import {
  calculateBafoegRepayment,
  createDefaultBafoegRepaymentInput,
  getBafoegDiscountPercent,
} from './bafoeg-repayment'

describe('bafoeg-repayment', () => {
  it('computes statutory discount, payoff amount, and after-tax ETF comparison', () => {
    expect(getBafoegDiscountPercent(10_000)).toBe(21)
    const defaults = createDefaultBafoegRepaymentInput()
    const result = calculateBafoegRepayment(defaults)

    expect(result.discountAmount).toBeCloseTo(2100, 4)
    expect(result.discountedPayoffAmount).toBeCloseTo(7900, 4)
    expect(result.repaymentMonths).toBe(Math.ceil(10_000 / 130))
    expect(result.earlyPayoffNetWealth).toBeGreaterThan(0)
    expect(result.investLumpSumNetWealth).toBeGreaterThan(0)
  })

  it('recommends early payoff when ETF return is low and discount is high', () => {
    const defaults = createDefaultBafoegRepaymentInput()
    const result = calculateBafoegRepayment({
      ...defaults,
      etfAnnualReturn: 0.02,
    })

    expect(result.recommendedOption).toBe('early_payoff')
    expect(result.netAdvantageEarlyPayoff).toBeGreaterThan(0)
  })

  it('recommends keeping installments when ETF return is high', () => {
    const defaults = createDefaultBafoegRepaymentInput()
    const result = calculateBafoegRepayment({
      ...defaults,
      etfAnnualReturn: 0.1,
    })

    expect(result.recommendedOption).toBe('keep_installments')
    expect(result.netAdvantageEarlyPayoff).toBeLessThan(0)
  })
})
