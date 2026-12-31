import { describe, expect, it } from 'vitest'
import {
  calculateRiesterExitComparison,
  createDefaultRiesterExitComparisonInput,
} from './riester-exit-comparison'

describe('riester-exit-comparison', () => {
  it('computes all three deterministic paths over 5 to 30 years', () => {
    const defaults = createDefaultRiesterExitComparisonInput()
    for (const horizonYears of [5, 15, 30]) {
      const result = calculateRiesterExitComparison({ ...defaults, horizonYears })
      expect(result.paths).toHaveLength(3)
      for (const path of result.paths) {
        expect(path.grossEndValue).toBeGreaterThan(0)
        expect(path.netEndValue).toBeGreaterThan(0)
        expect(path.netEndValue).toBeLessThanOrEqual(path.grossEndValue)
      }
      expect(result.paths[0].deltaVsKeep).toBe(0)
      expect(result.clawbackLoss).toBeGreaterThan(0)
    }
  })

  it('favors cancel_to_etf over long horizons with high ETF return spread', () => {
    const defaults = createDefaultRiesterExitComparisonInput()
    const result = calculateRiesterExitComparison({
      ...defaults,
      horizonYears: 30,
      riesterNetReturn: 0.015,
      etfNetReturn: 0.075,
    })
    expect(result.bestOption).toBe('cancel_to_etf')
    expect(result.paths[2].deltaVsKeep).toBeGreaterThan(0)
  })

  it('favors keep over short horizons with high clawback and low return spread', () => {
    const defaults = createDefaultRiesterExitComparisonInput()
    const result = calculateRiesterExitComparison({
      ...defaults,
      horizonYears: 5,
      riesterNetReturn: 0.04,
      etfNetReturn: 0.05,
    })
    expect(result.bestOption).toBe('keep')
  })
})
