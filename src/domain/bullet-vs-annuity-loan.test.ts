import { describe, expect, it } from 'vitest'
import {
  calculateBulletVsAnnuityLoan,
  createDefaultBulletVsAnnuityLoanInput,
} from './bullet-vs-annuity-loan'

describe('bullet-vs-annuity-loan', () => {
  it('computes remaining debt, after-tax ETF balance, and net wealth difference', () => {
    const defaults = createDefaultBulletVsAnnuityLoanInput()
    const result = calculateBulletVsAnnuityLoan(defaults)

    expect(result.annuityRemainingDebt).toBeGreaterThan(0)
    expect(result.annuityRemainingDebt).toBeLessThan(defaults.loanAmount)
    expect(result.bulletRemainingDebt).toBe(defaults.loanAmount)
    expect(result.bulletEtfAfterTax).toBeGreaterThan(0)
    expect(result.bulletEtfAfterTax).toBeLessThan(result.bulletEtfGrossBalance)
    expect(result.netWealthDifferenceBulletMinusAnnuity).toBeCloseTo(
      result.bulletNetWealth - result.annuityNetWealth,
      6,
    )
  })

  it('favors bullet+ETF when ETF return significantly exceeds loan interest rate', () => {
    const defaults = createDefaultBulletVsAnnuityLoanInput()
    const result = calculateBulletVsAnnuityLoan({
      ...defaults,
      etfAnnualReturn: 0.09,
    })

    expect(result.recommendedOption).toBe('bullet_etf')
    expect(result.netWealthDifferenceBulletMinusAnnuity).toBeGreaterThan(0)
  })

  it('favors annuity loan when ETF return is below loan interest rate', () => {
    const defaults = createDefaultBulletVsAnnuityLoanInput()
    const result = calculateBulletVsAnnuityLoan({
      ...defaults,
      etfAnnualReturn: 0.02,
    })

    expect(result.recommendedOption).toBe('annuity')
    expect(result.netWealthDifferenceBulletMinusAnnuity).toBeLessThan(0)
  })
})
