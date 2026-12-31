import { describe, expect, it } from 'vitest'
import {
  calculateChildcareTaxRelief,
  createDefaultChildcareTaxReliefInput,
} from './childcare-tax-relief'

describe('childcare-tax-relief', () => {
  it('caps deductible amount at 4,800 EUR per child (80% of 6,000 EUR)', () => {
    const base = createDefaultChildcareTaxReliefInput()
    const result = calculateChildcareTaxRelief({
      ...base,
      numberOfChildren: 2,
      annualChildcareCostPerChild: 8_000,
    })

    expect(result.rawDeductiblePerChild).toBe(6_400)
    expect(result.cappedDeductiblePerChild).toBe(4_800)
    expect(result.totalAnnualDeduction).toBe(9_600)
  })

  it('produces higher tax savings in higher tax brackets and compounds into ETF', () => {
    const base = createDefaultChildcareTaxReliefInput()
    const lowBracket = calculateChildcareTaxRelief({
      ...base,
      taxableIncome: 45_000,
      isJointFiling: false,
    })
    const highBracket = calculateChildcareTaxRelief({
      ...base,
      taxableIncome: 95_000,
      isJointFiling: false,
    })

    expect(highBracket.annualIncomeTaxSavings).toBeGreaterThan(lowBracket.annualIncomeTaxSavings)
    expect(highBracket.etfNetCapitalAtHorizon).toBeGreaterThan(highBracket.totalTaxSavingsInvested)
  })
})
