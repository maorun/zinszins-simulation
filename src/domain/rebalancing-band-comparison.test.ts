import { describe, expect, it } from 'vitest'
import {
  calculateRebalancingBandComparison,
  createDefaultRebalancingBandInput,
} from './rebalancing-band-comparison'

describe('rebalancing-band-comparison', () => {
  it('triggers fewer trades and lower realized gains tax with drift-band when Sparer-Pauschbetrag is exhausted', () => {
    const defaults = createDefaultRebalancingBandInput()
    const result = calculateRebalancingBandComparison({
      ...defaults,
      initialPortfolio: 500_000,
      annualSparerPauschbetrag: 0,
    })

    expect(result.calendar.rebalanceCount).toBe(defaults.horizonYears)
    expect(result.driftBand.rebalanceCount).toBeLessThan(result.calendar.rebalanceCount)
    expect(result.driftBand.totalRealizedGainsTax).toBeLessThanOrEqual(result.calendar.totalRealizedGainsTax)
    expect(result.driftBand.netEndValue).toBeGreaterThan(0)
  })

  it('respects narrower drift bands by triggering more rebalances', () => {
    const defaults = createDefaultRebalancingBandInput()
    const wide = calculateRebalancingBandComparison({ ...defaults, absoluteBandPercent: 10, relativeBandPercent: 30 })
    const narrow = calculateRebalancingBandComparison({ ...defaults, absoluteBandPercent: 2, relativeBandPercent: 10 })

    expect(narrow.driftBand.rebalanceCount).toBeGreaterThanOrEqual(wide.driftBand.rebalanceCount)
  })
})
