import { describe, expect, it } from 'vitest'
import {
  calculateCapitalGainsTaxBreakdown,
  calculateChurchTaxRateComparison,
  calculateEffectiveCapitalGainsRates,
} from './tax-rate-breakdown'

describe('calculateEffectiveCapitalGainsRates', () => {
  it('computes exact rates for 0% church tax (26.375%)', () => {
    const rates = calculateEffectiveCapitalGainsRates(0)

    expect(rates.abgeltungsteuerRate).toBeCloseTo(0.25, 6)
    expect(rates.solidaritaetszuschlagRate).toBeCloseTo(0.01375, 6)
    expect(rates.kirchensteuerRate).toBe(0)
    expect(rates.combinedRate).toBeCloseTo(0.26375, 6)
  })

  it('computes exact § 32d Abs. 1 EStG reduced rates for 8% church tax (27.8186%)', () => {
    const rates = calculateEffectiveCapitalGainsRates(0.08)

    expect(rates.abgeltungsteuerRate * 100).toBeCloseTo(24.51, 2)
    expect(rates.solidaritaetszuschlagRate * 100).toBeCloseTo(1.348, 3)
    expect(rates.kirchensteuerRate * 100).toBeCloseTo(1.961, 3)
    expect(rates.combinedRate * 100).toBeCloseTo(27.8186, 4)
  })

  it('computes exact § 32d Abs. 1 EStG reduced rates for 9% church tax (27.9951%)', () => {
    const rates = calculateEffectiveCapitalGainsRates(0.09)

    expect(rates.abgeltungsteuerRate * 100).toBeCloseTo(24.45, 2)
    expect(rates.solidaritaetszuschlagRate * 100).toBeCloseTo(1.345, 3)
    expect(rates.kirchensteuerRate * 100).toBeCloseTo(2.2, 3)
    expect(rates.combinedRate * 100).toBeCloseTo(27.9951, 4)
  })
})

describe('calculateCapitalGainsTaxBreakdown', () => {
  it('computes tax amounts without Teilfreistellung or Sparer-Pauschbetrag', () => {
    const result = calculateCapitalGainsTaxBreakdown({
      grossCapitalGain: 10000,
      teilfreistellungPercent: 0,
      sparerPauschbetrag: 0,
      churchTaxRate: 0,
    })

    expect(result.taxableGain).toBe(10000)
    expect(result.abgeltungsteuerAmount).toBe(2500)
    expect(result.solidaritaetszuschlagAmount).toBe(137.5)
    expect(result.kirchensteuerAmount).toBe(0)
    expect(result.totalTaxAmount).toBe(2637.5)
    expect(result.netCapitalGain).toBe(7362.5)
    expect(result.churchTaxExitSavings).toBe(0)
  })

  it('applies Teilfreistellung before Sparer-Pauschbetrag and computes savings', () => {
    // 10,000 EUR * (1 - 0.30) = 7,000 EUR after Teilfreistellung
    // 7,000 EUR - 1,000 EUR Sparer-Pauschbetrag = 6,000 EUR taxable
    const result = calculateCapitalGainsTaxBreakdown({
      grossCapitalGain: 10000,
      teilfreistellungPercent: 30,
      sparerPauschbetrag: 1000,
      churchTaxRate: 0.09,
    })

    expect(result.teilfreistellungAmount).toBe(3000)
    expect(result.gainAfterTeilfreistellung).toBe(7000)
    expect(result.usedSparerPauschbetrag).toBe(1000)
    expect(result.unusedSparerPauschbetrag).toBe(0)
    expect(result.taxableGain).toBe(6000)

    // 1466.99 (Abgeltungsteuer) + 80.68 (Soli) + 132.03 (KiSt) = 1679.70
    expect(result.totalTaxAmount).toBe(1679.7)
    // Compared to 0% KiSt: 6,000 * 0.26375 = 1,582.50 -> savings 97.20
    expect(result.churchTaxExitSavings).toBe(97.2)
    // Sparer-Pauschbetrag savings: 1,000 * 0.2799511... = 279.95
    expect(result.sparerPauschbetragSavings).toBeCloseTo(279.95, 2)
    expect(result.fullSparerPauschbetragSavings).toBeCloseTo(279.95, 2)
  })

  it('tracks unused Sparer-Pauschbetrag when gain after Teilfreistellung is smaller', () => {
    const result = calculateCapitalGainsTaxBreakdown({
      grossCapitalGain: 1000,
      teilfreistellungPercent: 30,
      sparerPauschbetrag: 1000,
      churchTaxRate: 0.08,
    })

    expect(result.gainAfterTeilfreistellung).toBe(700)
    expect(result.usedSparerPauschbetrag).toBe(700)
    expect(result.unusedSparerPauschbetrag).toBe(300)
    expect(result.taxableGain).toBe(0)
    expect(result.totalTaxAmount).toBe(0)
    expect(result.sparerPauschbetragSavings).toBeCloseTo(700 * 0.27818627, 2)
    expect(result.fullSparerPauschbetragSavings).toBeCloseTo(1000 * 0.27818627, 2)
  })

  it('clamps negative inputs safely', () => {
    const result = calculateCapitalGainsTaxBreakdown({
      grossCapitalGain: -500,
      teilfreistellungPercent: 150,
      sparerPauschbetrag: -100,
      churchTaxRate: 0,
    })

    expect(result.grossCapitalGain).toBe(0)
    expect(result.teilfreistellungPercent).toBe(100)
    expect(result.sparerPauschbetrag).toBe(0)
    expect(result.totalTaxAmount).toBe(0)
    expect(result.effectiveTaxRateOnGross).toBe(0)
  })

  it('compares all three church tax rates (0%, 8%, 9%)', () => {
    const scenarios = calculateChurchTaxRateComparison({
      grossCapitalGain: 10000,
      teilfreistellungPercent: 0,
      sparerPauschbetrag: 1000,
    })

    expect(scenarios).toHaveLength(3)
    expect(scenarios.map(s => s.rates.churchTaxRate)).toEqual([0, 0.08, 0.09])
    expect(scenarios[0].totalTaxAmount).toBe(2373.75)
    expect(scenarios[1].totalTaxAmount).toBe(2503.67)
    expect(scenarios[2].totalTaxAmount).toBe(2519.56)
  })
})
