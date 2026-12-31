import { describe, expect, it } from 'vitest'
import {
  calculateEtfTrackingDifference,
  createDefaultEtfTrackingDifferenceInput,
} from './etf-tracking-difference'

describe('etf-tracking-difference', () => {
  it('shows higher net capital when tracking difference beats TER over 10 to 40 years', () => {
    const base = createDefaultEtfTrackingDifferenceInput()
    const res10 = calculateEtfTrackingDifference({ ...base, years: 10 })
    const res40 = calculateEtfTrackingDifference({ ...base, years: 40 })

    expect(res10.tdNetFinalCapital).toBeGreaterThan(res10.terNetFinalCapital)
    expect(res10.netDifference).toBeGreaterThan(0)
    expect(res40.netDifference).toBeGreaterThan(res10.netDifference)
  })

  it('shows lower net capital when tracking difference is worse than TER', () => {
    const base = createDefaultEtfTrackingDifferenceInput()
    const result = calculateEtfTrackingDifference({
      ...base,
      ter: 0.002,
      trackingDifference: 0.005,
    })

    expect(result.tdNetFinalCapital).toBeLessThan(result.terNetFinalCapital)
    expect(result.netDifference).toBeLessThan(0)
  })

  it('applies 30% Teilfreistellung for equity ETFs vs 0% for bond ETFs', () => {
    const base = createDefaultEtfTrackingDifferenceInput()
    const equity = calculateEtfTrackingDifference({ ...base, teilfreistellungRate: 0.3 })
    const bond = calculateEtfTrackingDifference({ ...base, teilfreistellungRate: 0 })

    expect(equity.effectiveTaxRate).toBeCloseTo(0.26375 * 0.7, 5)
    expect(bond.effectiveTaxRate).toBeCloseTo(0.26375, 5)
    expect(equity.tdNetFinalCapital).toBeGreaterThan(bond.tdNetFinalCapital)
  })
})
