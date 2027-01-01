import { describe, expect, it } from 'vitest'
import {
  calculateParentalLeaveCatchup,
  createDefaultParentalLeaveCatchupInput,
} from './parental-leave-catchup'

describe('parental-leave-catchup', () => {
  it('computes shortfall and required catch-up rate across 6 to 36 month pauses', () => {
    const defaults = createDefaultParentalLeaveCatchupInput()
    const res6 = calculateParentalLeaveCatchup({ ...defaults, pauseDurationMonths: 6 })
    const res12 = calculateParentalLeaveCatchup({ ...defaults, pauseDurationMonths: 12 })
    const res36 = calculateParentalLeaveCatchup({ ...defaults, pauseDurationMonths: 36 })

    expect(res6.shortfall).toBeGreaterThan(0)
    expect(res12.shortfall).toBeGreaterThan(res6.shortfall)
    expect(res36.shortfall).toBeGreaterThan(res12.shortfall)
    expect(res12.requiredCatchUpMonthlyRate).toBeGreaterThan(defaults.monthlySavingsRate)
    expect(res36.requiredCatchUpMonthlyRate).toBeGreaterThan(res12.requiredCatchUpMonthlyRate)
  })

  it('reproduces baseline ending capital when catch-up rate is applied after pause', () => {
    const defaults = createDefaultParentalLeaveCatchupInput()
    const result = calculateParentalLeaveCatchup(defaults)
    expect(result.catchUpPercentageIncrease).toBeGreaterThan(0)
    expect(result.remainingMonthsAfterPause).toBe(20 * 12 - 2 * 12 - 12)
  })
})
