import { describe, expect, it } from 'vitest'
import {
  calculateStiftungDeduction,
  createDefaultStiftungDeductionInput,
  STIFTUNG_ENDOWMENT_CAPS,
} from './stiftung-deduction'

describe('calculateStiftungDeduction', () => {
  it('allocates endowment deduction equally over 10 years by default', () => {
    const input = createDefaultStiftungDeductionInput()
    const result = calculateStiftungDeduction(input)

    expect(result.maxLegalCap).toBe(STIFTUNG_ENDOWMENT_CAPS.single)
    expect(result.deductibleTotal).toBe(250_000)
    expect(result.nonDeductibleExcess).toBe(0)
    expect(result.yearlySchedule).toHaveLength(10)
    expect(result.yearlySchedule[0]?.effectiveDeduction).toBeCloseTo(25_000, 2)
    expect(result.totalEffectiveDeduction).toBeCloseTo(250_000, 2)
    expect(result.unusedCarryforward).toBeCloseTo(0, 2)
    expect(result.totalTaxSavings).toBeCloseTo(250_000 * 0.42 * 1.055, 2)
  })

  it('caps single at 1,000,000 EUR and married at 2,000,000 EUR', () => {
    const singleResult = calculateStiftungDeduction({
      ...createDefaultStiftungDeductionInput(),
      endowmentAmount: 1_500_000,
      filingStatus: 'single',
      annualTaxableIncome: 500_000,
    })
    expect(singleResult.maxLegalCap).toBe(1_000_000)
    expect(singleResult.deductibleTotal).toBe(1_000_000)
    expect(singleResult.nonDeductibleExcess).toBe(500_000)

    const marriedResult = calculateStiftungDeduction({
      ...createDefaultStiftungDeductionInput(),
      endowmentAmount: 1_500_000,
      filingStatus: 'married',
      annualTaxableIncome: 500_000,
    })
    expect(marriedResult.maxLegalCap).toBe(2_000_000)
    expect(marriedResult.deductibleTotal).toBe(1_500_000)
    expect(marriedResult.nonDeductibleExcess).toBe(0)
  })

  it('supports frontloaded allocation capped by annual taxable income', () => {
    const result = calculateStiftungDeduction({
      ...createDefaultStiftungDeductionInput(),
      endowmentAmount: 250_000,
      distributionYears: 5,
      annualTaxableIncome: 100_000,
      includeSolidaritySurcharge: false,
      allocationMode: 'frontloaded',
    })

    expect(result.yearlySchedule[0]?.effectiveDeduction).toBe(100_000)
    expect(result.yearlySchedule[1]?.effectiveDeduction).toBe(100_000)
    expect(result.yearlySchedule[2]?.effectiveDeduction).toBe(50_000)
    expect(result.yearlySchedule[3]?.effectiveDeduction).toBe(0)
    expect(result.totalTaxSavings).toBeCloseTo(250_000 * 0.42, 2)
    expect(result.effectiveNetCost).toBeCloseTo(250_000 * 0.58, 2)
  })

  it('tracks unused carryforward when income is too low within chosen years', () => {
    const result = calculateStiftungDeduction({
      ...createDefaultStiftungDeductionInput(),
      endowmentAmount: 200_000,
      distributionYears: 2,
      annualTaxableIncome: 60_000,
      allocationMode: 'frontloaded',
    })

    expect(result.totalEffectiveDeduction).toBe(120_000)
    expect(result.unusedCarryforward).toBe(80_000)
  })
})
