import { describe, expect, test } from 'vitest'
import { calculateAbgeltungsteuerRate, compareGoldEtcTax } from './gold-etc-tax'

describe('gold-etc-tax', () => {
  describe('holding period > 12 months', () => {
    test('physical-delivery ETC is completely tax-free after > 12 months while swap ETC pays Abgeltungsteuer', () => {
      const result = compareGoldEtcTax({
        purchaseCost: 10000,
        saleProceeds: 15000,
        holdingMonths: 13,
        personalIncomeTaxRate: 0.42,
        sparerPauschbetrag: 1000,
      })

      expect(result.isOverOneYear).toBe(true)
      expect(result.grossGain).toBe(5000)

      // Physical ETC: tax-free under § 23 EStG
      expect(result.physicalEtc.taxableGain).toBe(0)
      expect(result.physicalEtc.taxAmount).toBe(0)
      expect(result.physicalEtc.netProceeds).toBe(15000)
      expect(result.physicalEtc.isTaxFree).toBe(true)
      expect(result.physicalEtc.holdingPeriodStatus).toBe('tax_free_after_one_year')

      // Swap ETC: 5000 - 1000 Sparer-Pauschbetrag = 4000 taxable * 26.375% = 1055
      expect(result.swapEtc.sparerPauschbetragUsed).toBe(1000)
      expect(result.swapEtc.taxableGain).toBe(4000)
      expect(result.swapEtc.taxAmount).toBe(1055)
      expect(result.swapEtc.netProceeds).toBe(13945)
      expect(result.swapEtc.holdingPeriodStatus).toBe('not_applicable')

      // Net proceeds & return difference
      expect(result.netProceedsDifference).toBe(1055)
      expect(result.taxSavingsWithPhysical).toBe(1055)
      expect(result.netReturnDifference).toBeCloseTo(0.1055, 6)
    })
  })

  describe('holding period <= 12 months and Freigrenze', () => {
    test('exact 12 months is still within holding period and taxable if >= 1.000 € Freigrenze', () => {
      const result = compareGoldEtcTax({
        purchaseCost: 10000,
        saleProceeds: 15000,
        holdingMonths: 12,
        personalIncomeTaxRate: 0.35,
        sparerPauschbetrag: 1000,
      })

      expect(result.isOverOneYear).toBe(false)
      expect(result.physicalEtc.holdingPeriodStatus).toBe('within_holding_period')
      expect(result.physicalEtc.freigrenze).toBe(1000)
      expect(result.physicalEtc.freigrenzeApplied).toBe(false)
      expect(result.physicalEtc.taxableGain).toBe(5000)
      // 5000 * 35% = 1750
      expect(result.physicalEtc.taxAmount).toBe(1750)
      expect(result.physicalEtc.netProceeds).toBe(13250)

      // Swap ETC: (5000 - 1000) * 26.375% = 1055 -> net 13945
      expect(result.swapEtc.taxAmount).toBe(1055)
      expect(result.swapEtc.netProceeds).toBe(13945)

      // Swap ETC is better here because personal income tax (35%) > Abgeltungsteuer (26.375%) + Sparer-Pauschbetrag
      expect(result.netProceedsDifference).toBe(-695)
      expect(result.netReturnDifference).toBeCloseTo(-0.0695, 6)
    })

    test('gain strictly below 1.000 € Freigrenze is tax-free for physical ETC within <= 12 months', () => {
      const result = compareGoldEtcTax({
        purchaseCost: 10000,
        saleProceeds: 10999,
        holdingMonths: 6,
        personalIncomeTaxRate: 0.42,
        sparerPauschbetrag: 0,
      })

      expect(result.physicalEtc.freigrenze).toBe(1000)
      expect(result.physicalEtc.freigrenzeApplied).toBe(true)
      expect(result.physicalEtc.taxableGain).toBe(0)
      expect(result.physicalEtc.taxAmount).toBe(0)
      expect(result.physicalEtc.netProceeds).toBe(10999)
      expect(result.physicalEtc.isTaxFree).toBe(true)

      // Swap ETC without Sparer-Pauschbetrag pays 26.375% on 999 €
      expect(result.swapEtc.taxableGain).toBe(999)
      expect(result.swapEtc.taxAmount).toBe(263.49)
      expect(result.netProceedsDifference).toBe(263.49)
    })

    test('gain of exactly 1.000 € reaches Freigrenze and is fully taxable', () => {
      const result = compareGoldEtcTax({
        purchaseCost: 10000,
        saleProceeds: 11000,
        holdingMonths: 6,
        personalIncomeTaxRate: 0.30,
        sparerPauschbetrag: 1000,
      })

      expect(result.physicalEtc.freigrenzeApplied).toBe(false)
      expect(result.physicalEtc.taxableGain).toBe(1000)
      expect(result.physicalEtc.taxAmount).toBe(300)
      expect(result.physicalEtc.netProceeds).toBe(10700)

      // Swap ETC uses 1.000 € Sparer-Pauschbetrag -> 0 tax
      expect(result.swapEtc.taxableGain).toBe(0)
      expect(result.swapEtc.taxAmount).toBe(0)
      expect(result.netProceedsDifference).toBe(-300)
    })

    test('uses 600 € Freigrenze for tax years before 2024', () => {
      const result = compareGoldEtcTax({
        purchaseCost: 10000,
        saleProceeds: 10700,
        holdingMonths: 8,
        personalIncomeTaxRate: 0.35,
        taxYear: 2023,
      })

      expect(result.physicalEtc.freigrenze).toBe(600)
      expect(result.physicalEtc.freigrenzeApplied).toBe(false)
      expect(result.physicalEtc.taxableGain).toBe(700)
      expect(result.physicalEtc.taxAmount).toBe(245)
    })
  })

  describe('Abgeltungsteuer, Kirchensteuer and Sparer-Pauschbetrag', () => {
    test('calculates Abgeltungsteuer rate with and without Kirchensteuer', () => {
      expect(calculateAbgeltungsteuerRate(0)).toBe(0.26375)
      expect(calculateAbgeltungsteuerRate(0.08)).toBeCloseTo(0.25 / 1.02 * 1.135, 6)
      expect(calculateAbgeltungsteuerRate(0.09)).toBeCloseTo(0.25 / 1.0225 * 1.145, 6)
    })

    test('applies Kirchensteuer for swap ETC when configured', () => {
      const result = compareGoldEtcTax({
        purchaseCost: 10000,
        saleProceeds: 14000,
        holdingMonths: 24,
        personalIncomeTaxRate: 0.35,
        sparerPauschbetrag: 1000,
        churchTaxRate: 0.09,
      })

      const expectedRate = calculateAbgeltungsteuerRate(0.09)
      expect(result.swapEtc.taxableGain).toBe(3000)
      expect(result.swapEtc.taxAmount).toBe(Math.round(3000 * expectedRate * 100) / 100)
      expect(result.physicalEtc.taxAmount).toBe(0)
      expect(result.netProceedsDifference).toBe(result.swapEtc.taxAmount)
    })
  })

  describe('edge cases and validation', () => {
    test('handles losses without negative taxes', () => {
      const result = compareGoldEtcTax({
        purchaseCost: 10000,
        saleProceeds: 8000,
        holdingMonths: 6,
        personalIncomeTaxRate: 0.35,
      })

      expect(result.grossGain).toBe(-2000)
      expect(result.physicalEtc.taxableGain).toBe(0)
      expect(result.physicalEtc.taxAmount).toBe(0)
      expect(result.swapEtc.taxableGain).toBe(0)
      expect(result.swapEtc.taxAmount).toBe(0)
      expect(result.netProceedsDifference).toBe(0)
    })

    test('throws on invalid negative or out-of-range inputs', () => {
      expect(() =>
        compareGoldEtcTax({
          purchaseCost: -100,
          saleProceeds: 1000,
          holdingMonths: 12,
          personalIncomeTaxRate: 0.3,
        }),
      ).toThrow()

      expect(() =>
        compareGoldEtcTax({
          purchaseCost: 1000,
          saleProceeds: 1500,
          holdingMonths: 12,
          personalIncomeTaxRate: 1.5,
        }),
      ).toThrow()
    })
  })
})
