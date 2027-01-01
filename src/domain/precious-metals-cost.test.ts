import { describe, expect, it } from 'vitest'
import {
  calculatePreciousMetalsCost,
  createDefaultPreciousMetalsCostInput,
} from './precious-metals-cost'

describe('precious-metals-cost', () => {
  it('applies 0% VAT to investment gold and 19% VAT to silver', () => {
    const defaults = createDefaultPreciousMetalsCostInput()
    const gold = calculatePreciousMetalsCost({ ...defaults, metal: 'gold' })
    const silver = calculatePreciousMetalsCost({ ...defaults, metal: 'silver' })

    expect(gold.vatRate).toBe(0)
    expect(gold.vatCost).toBe(0)
    expect(silver.vatRate).toBe(0.19)
    expect(silver.vatCost).toBeGreaterThan(0)
    expect(gold.netEndValue).toBeGreaterThan(silver.netEndValue)
  })

  it('applies § 23 EStG speculation tax within 12 months when gain >= 1,000 EUR, and exempts >12 months', () => {
    const defaults = createDefaultPreciousMetalsCostInput()
    const shortHold = calculatePreciousMetalsCost({
      ...defaults,
      holdingMonths: 10,
      expectedAnnualReturn: 0.3,
      bidAskSpreadPercent: 1,
      annualStorageFeePercent: 0,
    })
    const longHold = calculatePreciousMetalsCost({
      ...defaults,
      holdingMonths: 13,
      expectedAnnualReturn: 0.3,
      bidAskSpreadPercent: 1,
      annualStorageFeePercent: 0,
    })

    expect(shortHold.speculationTaxApplies).toBe(true)
    expect(shortHold.speculationTax).toBeGreaterThan(0)
    expect(longHold.speculationTaxApplies).toBe(false)
    expect(longHold.speculationTax).toBe(0)
  })
})
