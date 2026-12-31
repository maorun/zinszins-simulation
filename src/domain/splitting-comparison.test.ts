import { describe, expect, it } from 'vitest'
import {
  calculateSplittingComparison,
  createDefaultSplittingComparisonInput,
} from './splitting-comparison'

describe('splitting-comparison', () => {
  it('shows significant splitting advantage for unequal partner incomes', () => {
    const defaults = createDefaultSplittingComparisonInput()
    const result = calculateSplittingComparison(defaults)

    expect(result.totalJointTax).toBeLessThan(result.totalIndividualTax)
    expect(result.splittingAdvantage).toBeGreaterThan(2_000)
    expect(result.recommendedFiling).toBe('joint')
  })

  it('shows zero splitting advantage when both partners have identical incomes', () => {
    const result = calculateSplittingComparison({
      partnerA: { taxableOtherIncome: 50_000, capitalGains: 1_000 },
      partnerB: { taxableOtherIncome: 50_000, capitalGains: 1_000 },
    })

    expect(result.splittingAdvantage).toBe(0)
    expect(result.totalJointTax).toBeCloseTo(result.totalIndividualTax, 2)
    expect(result.recommendedFiling).toBe('equal')
  })

  it('shares unused Sparer-Pauschbetrag across spouses in joint filing', () => {
    const result = calculateSplittingComparison({
      partnerA: { taxableOtherIncome: 60_000, capitalGains: 2_000 },
      partnerB: { taxableOtherIncome: 60_000, capitalGains: 0 },
    })

    // Individual: Partner A pays Abgeltungsteuer on 1,000 EUR; Joint: 2,000 EUR Sparer-Pauschbetrag covers all
    expect(result.jointCapitalTax).toBe(0)
    expect(result.splittingAdvantage).toBeGreaterThan(200)
  })
})
