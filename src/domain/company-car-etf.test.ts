import { describe, expect, it } from 'vitest'
import { calculateCompanyCarEtf, createDefaultCompanyCarEtfInput } from './company-car-etf'

describe('calculateCompanyCarEtf', () => {
  it('computes 1% vs 0.25% taxable benefit difference and net salary savings', () => {
    const result = calculateCompanyCarEtf({
      ...createDefaultCompanyCarEtfInput(),
      grossListPrice: 60_000,
      commuteDistanceKm: 0,
      marginalTaxAndSocialRatePercent: 40,
      annualEtfReturnPercent: 0,
      investmentYears: 5,
    })

    expect(result.combustionMonthlyTaxableBenefit).toBeCloseTo(600, 2)
    expect(result.evMonthlyTaxableBenefit).toBeCloseTo(150, 2)
    expect(result.monthlyTaxableBenefitDifference).toBeCloseTo(450, 2)
    expect(result.monthlyNetSalarySavings).toBeCloseTo(180, 2)
    expect(result.annualNetSalarySavings).toBeCloseTo(2_160, 2)
    expect(result.totalContributed).toBeCloseTo(180 * 60, 2)
    expect(result.etfEndBalance).toBeCloseTo(180 * 60, 2)
  })

  it('includes commute distance factor and compounds monthly savings into ETF', () => {
    const result = calculateCompanyCarEtf({
      grossListPrice: 50_000,
      commuteDistanceKm: 20,
      marginalTaxAndSocialRatePercent: 42,
      annualEtfReturnPercent: 7,
      investmentYears: 10,
    })

    // 50,000 * (0.01 + 0.0003 * 20) = 50,000 * 0.016 = 800
    expect(result.combustionMonthlyTaxableBenefit).toBeCloseTo(800, 2)
    // Quartered for EV: 200
    expect(result.evMonthlyTaxableBenefit).toBeCloseTo(200, 2)
    expect(result.monthlyTaxableBenefitDifference).toBeCloseTo(600, 2)
    expect(result.monthlyNetSalarySavings).toBeCloseTo(252, 2)
    expect(result.etfEndBalance).toBeGreaterThan(result.totalContributed)
    expect(result.totalInvestmentGain).toBeCloseTo(result.etfEndBalance - result.totalContributed, 2)
  })

  it('clamps negative inputs safely to zero', () => {
    const result = calculateCompanyCarEtf({
      grossListPrice: -10_000,
      commuteDistanceKm: -5,
      marginalTaxAndSocialRatePercent: -10,
      annualEtfReturnPercent: -5,
      investmentYears: 1,
    })

    expect(result.combustionMonthlyTaxableBenefit).toBe(0)
    expect(result.evMonthlyTaxableBenefit).toBe(0)
    expect(result.etfEndBalance).toBe(0)
  })
})
