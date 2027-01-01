import { describe, expect, it } from 'vitest'
import {
  calculateKirchensteuerKappung,
  createDefaultKirchensteuerKappungInput,
} from './kirchensteuer-kappung'

describe('calculateKirchensteuerKappung', () => {
  it('applies 3.5% Kappung in NRW when uncapped 9% Kirchensteuer exceeds the cap', () => {
    const result = calculateKirchensteuerKappung({
      stateCode: 'nw',
      taxableIncome: 300_000,
      incomeTax: 120_000,
    })

    // Uncapped: 9% of 120,000 = 10,800; Capped: 3.5% of 300,000 = 10,500
    expect(result.uncappedKirchensteuer).toBeCloseTo(10_800, 2)
    expect(result.cappedLimit).toBeCloseTo(10_500, 2)
    expect(result.effectiveKirchensteuer).toBeCloseTo(10_500, 2)
    expect(result.kappungApplied).toBe(true)
    expect(result.kappungSavings).toBeCloseTo(300, 2)
  })

  it('applies 2.75% Kappung in Baden-Württemberg with 8% Kirchensteuer', () => {
    const result = calculateKirchensteuerKappung({
      stateCode: 'bw',
      taxableIncome: 400_000,
      incomeTax: 165_000,
    })

    // Uncapped: 8% of 165,000 = 13,200; Capped: 2.75% of 400,000 = 11,000
    expect(result.uncappedKirchensteuer).toBeCloseTo(13_200, 2)
    expect(result.cappedLimit).toBeCloseTo(11_000, 2)
    expect(result.effectiveKirchensteuer).toBeCloseTo(11_000, 2)
    expect(result.kappungApplied).toBe(true)
    expect(result.kappungSavings).toBeCloseTo(2_200, 2)
  })

  it('does not cap Kirchensteuer in Bayern', () => {
    const result = calculateKirchensteuerKappung({
      ...createDefaultKirchensteuerKappungInput(),
      stateCode: 'by',
      taxableIncome: 500_000,
      incomeTax: 210_000,
    })

    expect(result.cappedLimit).toBeNull()
    expect(result.kappungApplied).toBe(false)
    expect(result.kappungSavings).toBe(0)
    expect(result.effectiveKirchensteuer).toBeCloseTo(210_000 * 0.08, 2)
  })

  it('does not trigger Kappung for moderate incomes below the threshold', () => {
    const result = calculateKirchensteuerKappung({
      stateCode: 'sl',
      taxableIncome: 80_000,
      incomeTax: 20_000,
    })

    // Uncapped: 1,800; Cap: 4% of 80,000 = 3,200
    expect(result.kappungApplied).toBe(false)
    expect(result.effectiveKirchensteuer).toBeCloseTo(1_800, 2)
    expect(result.kappungSavings).toBe(0)
  })
})
