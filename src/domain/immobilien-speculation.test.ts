import { describe, expect, it } from 'vitest'
import {
  calculateImmobilienSpeculation,
  createDefaultImmobilienSpeculationInput,
} from './immobilien-speculation'

describe('immobilien-speculation', () => {
  it('taxes nominal gain plus AfA recapture when sold before 10 years', () => {
    const base = createDefaultImmobilienSpeculationInput()
    const result = calculateImmobilienSpeculation({
      ...base,
      holdingYears: 7,
    })

    // costBasis = 385,000; netSale = 428,000; nominalGain = 43,000
    // cumulativeAfa = 385,000 * 0.75 * 0.02 * 7 = 40,425 -> taxableGain = 83,425
    expect(result.isWithinSpeculationPeriod).toBe(true)
    expect(result.nominalGain).toBe(43_000)
    expect(result.cumulativeAfa).toBe(40_425)
    expect(result.taxableGainIfSoldNow).toBe(83_425)
    expect(result.speculationTaxIfSoldNow).toBeGreaterThan(30_000)
    expect(result.taxSavedByWaiting).toBe(result.speculationTaxIfSoldNow)
  })

  it('makes sale completely tax-free from year 10 onward', () => {
    const base = createDefaultImmobilienSpeculationInput()
    const result = calculateImmobilienSpeculation({
      ...base,
      holdingYears: 10,
    })

    expect(result.isWithinSpeculationPeriod).toBe(false)
    expect(result.taxableGainIfSoldNow).toBe(0)
    expect(result.speculationTaxIfSoldNow).toBe(0)
    expect(result.netProceedsIfSoldNow).toBe(result.netProceedsAfter10Years)
  })

  it('applies § 23 Abs. 3 Satz 5 EStG Freigrenze (1,000 EUR) for small gains', () => {
    const base = createDefaultImmobilienSpeculationInput()
    const result = calculateImmobilienSpeculation({
      ...base,
      purchasePrice: 300_000,
      acquisitionCosts: 0,
      salePrice: 300_900,
      sellingCosts: 0,
      annualAfaRate: 0,
      holdingYears: 3,
    })

    expect(result.taxableGainIfSoldNow).toBe(0)
    expect(result.speculationTaxIfSoldNow).toBe(0)
  })
})
