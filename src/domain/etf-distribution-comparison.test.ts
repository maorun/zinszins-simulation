import { describe, expect, it } from 'vitest'
import {
  calculateEtfDistributionComparison,
  createDefaultEtfDistributionComparisonInput,
} from './etf-distribution-comparison'

describe('etf-distribution-comparison', () => {
  it('calculates Vorabpauschale, Sparer-Pauschbetrag usage, and net wealth for both variants', () => {
    const defaults = createDefaultEtfDistributionComparisonInput()
    const result = calculateEtfDistributionComparison(defaults)

    expect(result.accumulating.totalFreibetragUsed).toBeGreaterThan(0)
    expect(result.distributing.totalFreibetragUsed).toBeGreaterThan(0)
    expect(result.accumulating.netEndWealth).toBeGreaterThan(0)
    expect(result.distributing.netEndWealth).toBeGreaterThan(0)
  })

  it('favors distributing when Sparer-Pauschbetrag shields dividends that exceed Vorabpauschale', () => {
    const defaults = createDefaultEtfDistributionComparisonInput()
    const result = calculateEtfDistributionComparison({
      ...defaults,
      initialInvestment: 50_000,
      annualContribution: 0,
      horizonYears: 15,
      basiszins: 0.01,
      dividendYield: 0.025,
      annualSparerPauschbetrag: 2000,
    })

    expect(result.distributing.totalFreibetragUsed).toBeGreaterThan(result.accumulating.totalFreibetragUsed)
    expect(result.betterVariant).toBe('distributing')
  })

  it('favors accumulating when portfolio is large and dividends exceed Sparer-Pauschbetrag', () => {
    const defaults = createDefaultEtfDistributionComparisonInput()
    const result = calculateEtfDistributionComparison({
      ...defaults,
      initialInvestment: 300_000,
      annualContribution: 12_000,
      horizonYears: 30,
      basiszins: 0.02,
      dividendYield: 0.03,
      annualSparerPauschbetrag: 1000,
    })

    expect(result.betterVariant).toBe('accumulating')
    expect(result.advantageNetWealth).toBeGreaterThan(0)
  })
})
