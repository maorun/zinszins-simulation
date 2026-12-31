import { describe, expect, it } from 'vitest'
import {
  calculateCareGradeGap,
  createDefaultCareGradeGapInput,
  getStatutoryCareBenefit,
  PFLEGEGRAD_BENEFIT_TABLE,
} from './care-grade-gap'

describe('care-grade-gap', () => {
  it('provides SGB XI benefit tables for Pflegegrade 1-5 across all settings', () => {
    expect(Object.keys(PFLEGEGRAD_BENEFIT_TABLE)).toHaveLength(5)
    expect(getStatutoryCareBenefit(2, 'ambulant_pflegegeld')).toBe(347)
    expect(getStatutoryCareBenefit(3, 'ambulant_sachleistung')).toBe(1497)
    expect(getStatutoryCareBenefit(5, 'stationaer')).toBe(2096)
  })

  it('computes monthly out-of-pocket gap and required portfolio withdrawal', () => {
    const result = calculateCareGradeGap({
      pflegegrad: 3,
      setting: 'stationaer',
      expectedMonthlyCareCost: 3400,
      monthlyPensionAvailable: 1400,
      privateCareInsuranceMonthly: 200,
    })

    // 3400 - 1319 (SGB XI) - 200 (private) = 1881 out-of-pocket; 1881 - 1400 pension = 481 withdrawal
    expect(result.statutoryBenefit).toBe(1319)
    expect(result.monthlyOutOfPocketGap).toBe(1881)
    expect(result.requiredMonthlyPortfolioWithdrawal).toBe(481)
    expect(result.requiredAnnualPortfolioWithdrawal).toBe(481 * 12)
    expect(result.overviewAllGrades).toHaveLength(5)
  })

  it('clamps withdrawal to zero when pension and benefits exceed care costs', () => {
    const defaults = createDefaultCareGradeGapInput()
    const result = calculateCareGradeGap({
      ...defaults,
      pflegegrad: 5,
      expectedMonthlyCareCost: 2500,
      monthlyPensionAvailable: 2000,
    })
    expect(result.requiredMonthlyPortfolioWithdrawal).toBe(0)
  })
})
