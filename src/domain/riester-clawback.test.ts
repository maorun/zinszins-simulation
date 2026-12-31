import { describe, expect, it } from 'vitest'
import {
  calculateRiesterClawback,
  createDefaultRiesterClawbackInput,
} from './riester-clawback'

describe('riester-clawback', () => {
  it('calculates Zulagen clawback, tax-advantage clawback, gains tax, and net surrender payout', () => {
    const result = calculateRiesterClawback({
      contractValue: 28_000,
      totalOwnContributions: 16_000,
      totalZulagenReceived: 4_500,
      totalTaxSavingsReceived: 2_500,
      marginalTaxRate: 0.35,
      contractYears: 12,
      ageAtCancellation: 45,
      cancellationFee: 150,
    })

    // totalStateClawback = 7,000; taxableGainsFull = 28,000 - 16,000 - 4,500 = 7,500
    // gainsIncomeTax = 7,500 * 0.35 = 2,625; netSurrenderPayout = 28,000 - 7,000 - 150 - 2,625 = 18,225
    expect(result.zulagenClawback).toBe(4_500)
    expect(result.taxSavingsClawback).toBe(2_500)
    expect(result.totalStateClawback).toBe(7_000)
    expect(result.taxableGainsFull).toBe(7_500)
    expect(result.halvedTaxationApplies).toBe(false)
    expect(result.gainsIncomeTax).toBe(2_625)
    expect(result.netSurrenderPayout).toBe(18_225)
  })

  it('applies 50% gain relief when age >= 62 and contract duration >= 12 years', () => {
    const base = createDefaultRiesterClawbackInput()
    const result = calculateRiesterClawback({
      ...base,
      ageAtCancellation: 62,
      contractYears: 12,
    })

    expect(result.halvedTaxationApplies).toBe(true)
    expect(result.taxableGainsAfterRelief).toBe(3_750)
    expect(result.gainsIncomeTax).toBeCloseTo(1_312.5, 2)
  })

  it('clamps net surrender payout at zero when clawbacks exceed contract value', () => {
    const result = calculateRiesterClawback({
      contractValue: 2_000,
      totalOwnContributions: 1_500,
      totalZulagenReceived: 2_000,
      totalTaxSavingsReceived: 1_000,
      marginalTaxRate: 0.3,
      contractYears: 5,
      ageAtCancellation: 35,
      cancellationFee: 100,
    })

    expect(result.netSurrenderPayout).toBe(0)
    expect(result.effectiveLossPercent).toBe(100)
  })
})
