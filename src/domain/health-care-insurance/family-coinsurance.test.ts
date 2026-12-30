import { describe, expect, test } from 'vitest'
import {
  checkFamilyCoInsuranceLimit,
  getDefaultFamilyCoInsuranceInput,
  getStatutoryFamilyCoInsuranceLimit,
} from './family-coinsurance'

describe('family-coinsurance', () => {
  test('returns multi-year statutory regular and minijob limits', () => {
    expect(getStatutoryFamilyCoInsuranceLimit(2024, false)).toBe(505)
    expect(getStatutoryFamilyCoInsuranceLimit(2025, false)).toBe(535)
    expect(getStatutoryFamilyCoInsuranceLimit(2026, false)).toBe(565)

    expect(getStatutoryFamilyCoInsuranceLimit(2024, true)).toBe(538)
    expect(getStatutoryFamilyCoInsuranceLimit(2025, true)).toBe(556)
    expect(getStatutoryFamilyCoInsuranceLimit(2026, true)).toBe(603)
  })

  test('confirms threshold compliance when income is below or equal to limit', () => {
    const result = checkFamilyCoInsuranceLimit({
      year: 2026,
      annualGrossCapitalGains: 5000,
      sparerPauschbetrag: 1000,
      annualRentalIncome: 1200,
      annualOtherIncome: 0,
    })

    // (4000 + 1200) / 12 = 433.33 €/month <= 565 €
    expect(result.taxableCapitalGains).toBe(4000)
    expect(result.monthlyLimit).toBe(565)
    expect(result.monthlyRelevantIncome).toBeCloseTo(433.3333, 3)
    expect(result.withinLimit).toBe(true)
    expect(result.triggersOwnContribution).toBe(false)
    expect(result.monthlyMarginOrExcess).toBeCloseTo(131.6667, 3)
    expect(result.annualMarginOrExcess).toBeCloseTo(1580, 3)
  })

  test('deducts Sparer-Pauschbetrag before checking the monthly threshold', () => {
    // In 2025, limit is 535 €/month = 6,420 €/year.
    // With 7,420 € gross capital gains and 1,000 € Sparer-Pauschbetrag -> exactly 535 €/month.
    const exactResult = checkFamilyCoInsuranceLimit({
      year: 2025,
      annualGrossCapitalGains: 7420,
      annualRentalIncome: 0,
      annualOtherIncome: 0,
    })

    expect(exactResult.taxableCapitalGains).toBe(6420)
    expect(exactResult.monthlyRelevantIncome).toBe(535)
    expect(exactResult.withinLimit).toBe(true)
    expect(exactResult.triggersOwnContribution).toBe(false)
    expect(exactResult.monthlyMarginOrExcess).toBe(0)

    // Capital gains below Sparer-Pauschbetrag result in 0 taxable capital gains
    const belowAllowance = checkFamilyCoInsuranceLimit({
      year: 2025,
      annualGrossCapitalGains: 850,
      sparerPauschbetrag: 1000,
      annualRentalIncome: 0,
      annualOtherIncome: 0,
    })

    expect(belowAllowance.taxableCapitalGains).toBe(0)
    expect(belowAllowance.monthlyRelevantIncome).toBe(0)
    expect(belowAllowance.withinLimit).toBe(true)
  })

  test('detects combined breach from rental income and capital gains', () => {
    // Capital gains alone: (4600 - 1000) / 12 = 300 €/month (within 505 €)
    // Rental income alone: 3000 / 12 = 250 €/month (within 505 €)
    // Combined: 550 €/month > 505 € (2024 limit) -> exceeds by 45 €/month
    const result = checkFamilyCoInsuranceLimit({
      year: 2024,
      annualGrossCapitalGains: 4600,
      sparerPauschbetrag: 1000,
      annualRentalIncome: 3000,
      annualOtherIncome: 0,
    })

    expect(result.monthlyLimit).toBe(505)
    expect(result.monthlyCapitalGains).toBe(300)
    expect(result.monthlyRentalIncome).toBe(250)
    expect(result.monthlyRelevantIncome).toBe(550)
    expect(result.withinLimit).toBe(false)
    expect(result.triggersOwnContribution).toBe(true)
    expect(result.monthlyMarginOrExcess).toBe(-45)
    expect(result.annualMarginOrExcess).toBe(-540)
  })

  test('applies Minijob limit when minijobMonthlyIncome is positive', () => {
    const withinMinijob = checkFamilyCoInsuranceLimit({
      year: 2026,
      annualGrossCapitalGains: 1000,
      annualRentalIncome: 0,
      annualOtherIncome: 0,
      minijobMonthlyIncome: 603,
    })

    expect(withinMinijob.isMinijobActive).toBe(true)
    expect(withinMinijob.monthlyLimit).toBe(603)
    expect(withinMinijob.withinLimit).toBe(true)
    expect(withinMinijob.triggersOwnContribution).toBe(false)

    const exceedsMinijob = checkFamilyCoInsuranceLimit({
      year: 2025,
      annualGrossCapitalGains: 2200, // 1200 taxable -> 100 €/month
      annualRentalIncome: 0,
      annualOtherIncome: 0,
      minijobMonthlyIncome: 500, // total 600 €/month > 556 €
    })

    expect(exceedsMinijob.isMinijobActive).toBe(true)
    expect(exceedsMinijob.monthlyLimit).toBe(556)
    expect(exceedsMinijob.monthlyRelevantIncome).toBe(600)
    expect(exceedsMinijob.withinLimit).toBe(false)
    expect(exceedsMinijob.triggersOwnContribution).toBe(true)
    expect(exceedsMinijob.monthlyMarginOrExcess).toBe(-44)
  })

  test('supports configurable monthly limit override and default input', () => {
    const defaults = getDefaultFamilyCoInsuranceInput()
    expect(defaults.year).toBe(2026)
    expect(defaults.sparerPauschbetrag).toBe(1000)

    const overridden = checkFamilyCoInsuranceLimit({
      year: 2026,
      annualGrossCapitalGains: 8200, // 7200 taxable -> 600 €/month
      annualRentalIncome: 0,
      annualOtherIncome: 0,
      monthlyLimitOverride: 620,
    })

    expect(overridden.monthlyLimit).toBe(620)
    expect(overridden.withinLimit).toBe(true)
    expect(overridden.monthlyMarginOrExcess).toBe(20)
  })
})
