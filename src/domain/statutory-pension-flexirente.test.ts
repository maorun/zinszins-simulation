import { describe, expect, it } from 'vitest'
import {
  calculateFlexirente,
  createDefaultFlexirenteInput,
} from './statutory-pension-flexirente'

describe('statutory-pension-flexirente', () => {
  it('applies +0.5% per month deferral bonus for full deferral', () => {
    const base = createDefaultFlexirenteInput()
    const result = calculateFlexirente({
      ...base,
      baseMonthlyPension: 2_000,
      deferralMonths: 24,
      partialPensionShareDuringDeferral: 0,
    })

    // 24 * 0.5% = +12% -> 2,240 EUR/month
    expect(result.deferralBonusFactor).toBe(1.12)
    expect(result.effectiveBonusPercent).toBe(12)
    expect(result.monthlyGrossAfterDeferral).toBe(2_240)
    expect(result.monthlyNetGain).toBeGreaterThan(0)
    expect(result.breakevenYears).toBeCloseTo(16.7, 1)
  })

  it('models Flexirente partial pension where only deferred share receives bonus', () => {
    const base = createDefaultFlexirenteInput()
    const result = calculateFlexirente({
      ...base,
      baseMonthlyPension: 2_000,
      deferralMonths: 20,
      partialPensionShareDuringDeferral: 0.5,
    })

    // 50% drawn (1,000 EUR) + 50% deferred with +10% bonus (1,100 EUR) = 2,100 EUR
    expect(result.monthlyGrossDuringDeferral).toBe(1_000)
    expect(result.monthlyGrossAfterDeferral).toBe(2_100)
    expect(result.effectiveBonusPercent).toBe(5)
  })

  it('applies § 22 EStG Besteuerungsanteil and Werbungskostenpauschbetrag to net pension', () => {
    const base = createDefaultFlexirenteInput()
    const result = calculateFlexirente({
      ...base,
      baseMonthlyPension: 1_000,
      deferralMonths: 0,
      retirementStartYear: 2040,
      marginalTaxRate: 0.2,
    })

    // Start year 2040 -> 91% Besteuerungsanteil (Wachstumschancengesetz); 12,000 * 0.91 - 102 = 10,818 EUR taxable
    expect(result.taxablePercentage).toBe(91)
    expect(result.annualTaxableAmount).toBe(10_818)
    expect(result.annualIncomeTax).toBeCloseTo(2_163.6, 2)
    expect(result.monthlyNetAfterDeferral).toBeCloseTo((12_000 - 2_163.6) / 12, 2)
  })
})
