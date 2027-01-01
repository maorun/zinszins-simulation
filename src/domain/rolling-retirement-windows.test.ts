import { describe, expect, it } from 'vitest'
import {
  calculateRollingRetirementWindows,
  createDefaultRollingRetirementWindowsInput,
} from './rolling-retirement-windows'

describe('rolling-retirement-windows', () => {
  it('computes 24 rolling windows with worst, median, and best ending wealth', () => {
    const defaults = createDefaultRollingRetirementWindowsInput()
    const summary = calculateRollingRetirementWindows(defaults)

    expect(summary.windowCount).toBe(24)
    expect(summary.windows).toHaveLength(24)
    expect(summary.worstWindow.endingWealth).toBeLessThanOrEqual(summary.medianWindow.endingWealth)
    expect(summary.medianWindow.endingWealth).toBeLessThanOrEqual(summary.bestWindow.endingWealth)
    expect(summary.survivalRatePercent).toBeGreaterThanOrEqual(0)
    expect(summary.survivalRatePercent).toBeLessThanOrEqual(100)
  })

  it('records depletion years when withdrawal rate is unsustainable', () => {
    const defaults = createDefaultRollingRetirementWindowsInput()
    const summary = calculateRollingRetirementWindows({
      ...defaults,
      indexId: 'dax',
      initialCapital: 200_000,
      annualWithdrawal: 30_000,
      windowYears: 25,
    })

    expect(summary.survivedCount).toBeLessThan(summary.windowCount)
    expect(summary.worstWindow.survived).toBe(false)
    expect(summary.worstWindow.depletionYear).not.toBeNull()
  })
})
