import { describe, expect, it } from 'vitest'
import { calculatePurchasingPowerTimeline } from './purchasing-power'

describe('calculatePurchasingPowerTimeline', () => {
  it('computes nominal-to-real delta and cumulative purchasing power loss', () => {
    const result = calculatePurchasingPowerTimeline({
      startingCapital: 10000,
      monthlySavings: 500,
      annualReturnRatePercent: 6,
      inflationRatePercent: 2,
      horizonYears: 10,
    })

    expect(result.entries).toHaveLength(10)
    expect(result.finalNominalCapital).toBeGreaterThan(result.finalRealPurchasingPower)
    expect(result.finalLossEuro).toBeCloseTo(
      result.finalNominalCapital - result.finalRealPurchasingPower,
      6,
    )
    expect(result.finalLossPercent).toBeCloseTo(
      (result.finalLossEuro / result.finalNominalCapital) * 100,
      6,
    )

    const year1 = result.entries[0]
    // Year 1: 10000 * 1.06 + 6000 = 16600; real = 16600 / 1.02
    expect(year1.nominalCapital).toBeCloseTo(16600, 6)
    expect(year1.realPurchasingPower).toBeCloseTo(16600 / 1.02, 6)
    expect(year1.cumulativeLossEuro).toBeCloseTo(16600 - 16600 / 1.02, 6)
    expect(year1.cumulativeLossPercent).toBeCloseTo((1 - 1 / 1.02) * 100, 6)
  })

  it('preserves full purchasing power when inflation is 0%', () => {
    const result = calculatePurchasingPowerTimeline({
      startingCapital: 25000,
      monthlySavings: 300,
      annualSavings: 1200,
      annualReturnRatePercent: 5,
      inflationRatePercent: 0,
      horizonYears: 20,
    })

    expect(result.finalRealPurchasingPower).toBeCloseTo(result.finalNominalCapital, 6)
    expect(result.finalLossEuro).toBeCloseTo(0, 6)
    expect(result.finalLossPercent).toBeCloseTo(0, 6)
    expect(result.entries.every(entry => entry.inflationFactor === 1)).toBe(true)
  })

  it('extracts decade milestones (10, 20, 30, 40) and final end year', () => {
    const result30 = calculatePurchasingPowerTimeline({
      startingCapital: 10000,
      monthlySavings: 500,
      annualReturnRatePercent: 7,
      inflationRatePercent: 2.5,
      horizonYears: 30,
    })
    expect(result30.milestones.map(m => m.year)).toEqual([10, 20, 30])

    const result45 = calculatePurchasingPowerTimeline({
      startingCapital: 10000,
      monthlySavings: 500,
      annualReturnRatePercent: 7,
      inflationRatePercent: 2.5,
      horizonYears: 45,
    })
    expect(result45.milestones.map(m => m.year)).toEqual([10, 20, 30, 40, 45])

    const result15 = calculatePurchasingPowerTimeline({
      startingCapital: 5000,
      monthlySavings: 250,
      annualReturnRatePercent: 5,
      inflationRatePercent: 2,
      horizonYears: 15,
    })
    expect(result15.milestones.map(m => m.year)).toEqual([10, 15])
  })

  it('handles zero horizon years gracefully', () => {
    const result = calculatePurchasingPowerTimeline({
      startingCapital: 15000,
      monthlySavings: 400,
      annualReturnRatePercent: 6,
      inflationRatePercent: 2,
      horizonYears: 0,
    })

    expect(result.entries).toHaveLength(0)
    expect(result.milestones).toHaveLength(0)
    expect(result.finalNominalCapital).toBe(15000)
    expect(result.finalRealPurchasingPower).toBe(15000)
    expect(result.finalLossEuro).toBe(0)
    expect(result.finalLossPercent).toBe(0)
  })
})
