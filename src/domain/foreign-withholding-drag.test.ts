import { describe, expect, it } from 'vitest'
import {
  calculateForeignWithholdingDrag,
  createDefaultForeignWithholdingDragInput,
  FOREIGN_WITHHOLDING_PRESETS,
} from './foreign-withholding-drag'

describe('calculateForeignWithholdingDrag', () => {
  it('caps German credit at 15% for Switzerland (35%) and computes non-creditable drag', () => {
    const result = calculateForeignWithholdingDrag({
      ...createDefaultForeignWithholdingDragInput(),
      portfolioValue: 100_000,
      grossDividendYieldPercent: 4,
      country: 'switzerland',
      foreignWithholdingRatePercent: FOREIGN_WITHHOLDING_PRESETS.switzerland.withholdingRatePercent,
      remainingSparerPauschbetrag: 0,
      reclaimRatePercent: 0,
    })

    // Gross = 4,000; 35% withheld = 1,400; 15% creditable = 600
    expect(result.grossDividend).toBeCloseTo(4_000, 2)
    expect(result.foreignTaxWithheld).toBeCloseTo(1_400, 2)
    expect(result.creditableForeignTax).toBeCloseTo(600, 2)
    // Remaining German base = 1,000 - 600 = 400; + 5.5% SolZ = 422
    expect(result.remainingGermanTax).toBeCloseTo(422, 2)
    expect(result.nonCreditableExcessDrag).toBeCloseTo(800, 2)
    expect(result.totalTaxBurden).toBeCloseTo(1_822, 2)
    expect(result.netDividend).toBeCloseTo(2_178, 2)
    expect(result.netDividendYieldPercent).toBeCloseTo(2.178, 3)
  })

  it('fully credits USA 15% withholding without excess drag when no Pauschbetrag applies', () => {
    const result = calculateForeignWithholdingDrag({
      portfolioValue: 100_000,
      grossDividendYieldPercent: 3,
      country: 'usa',
      foreignWithholdingRatePercent: 15,
      remainingSparerPauschbetrag: 0,
      reclaimRatePercent: 0,
    })

    expect(result.foreignTaxWithheld).toBeCloseTo(450, 2)
    expect(result.creditableForeignTax).toBeCloseTo(450, 2)
    expect(result.nonCreditableExcessDrag).toBeCloseTo(0, 2)
    // Remaining German: (750 - 450) * 1.055 = 316.50
    expect(result.remainingGermanTax).toBeCloseTo(316.5, 2)
    expect(result.totalTaxBurden).toBeCloseTo(766.5, 2)
  })

  it('reduces creditable tax when Sparer-Pauschbetrag covers the dividend', () => {
    const result = calculateForeignWithholdingDrag({
      portfolioValue: 50_000,
      grossDividendYieldPercent: 4,
      country: 'france',
      foreignWithholdingRatePercent: 25,
      remainingSparerPauschbetrag: 2_000,
      reclaimRatePercent: 0,
    })

    expect(result.taxableDividend).toBe(0)
    expect(result.creditableForeignTax).toBe(0)
    expect(result.remainingGermanTax).toBe(0)
    expect(result.nonCreditableExcessDrag).toBeCloseTo(500, 2)
  })

  it('applies reclaim success rate to reduce final unreclaimed drag', () => {
    const result = calculateForeignWithholdingDrag({
      ...createDefaultForeignWithholdingDragInput(),
      portfolioValue: 100_000,
      grossDividendYieldPercent: 4,
      reclaimRatePercent: 100,
    })

    expect(result.reclaimedForeignTax).toBeCloseTo(800, 2)
    expect(result.finalUnreclaimedDrag).toBeCloseTo(0, 2)
  })
})
