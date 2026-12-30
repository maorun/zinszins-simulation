import { describe, expect, it } from 'vitest'
import {
  calculateEffectiveMarginalTaxRate,
  calculateKinderfreibetragOptimization,
  KINDERFREIBETRAG_CONSTANTS,
  projectChildKindergeldSavings,
} from './kinderfreibetrag'

describe('kinderfreibetrag', () => {
  describe('calculateEffectiveMarginalTaxRate', () => {
    it('adds 5.5% SolZ and optional church tax to marginal income tax rate', () => {
      expect(calculateEffectiveMarginalTaxRate(0.42, true, 0)).toBeCloseTo(0.4431, 6)
      expect(calculateEffectiveMarginalTaxRate(0.42, true, 0.09)).toBeCloseTo(0.4809, 6)
      expect(calculateEffectiveMarginalTaxRate(0.42, false, 0)).toBeCloseTo(0.42, 6)
      expect(calculateEffectiveMarginalTaxRate(0, true, 0.09)).toBe(0)
    })
  })

  describe('calculateKinderfreibetragOptimization - Günstigerprüfung thresholds', () => {
    it('favors Kindergeld for married parents below the threshold in 2025', () => {
      const result = calculateKinderfreibetragOptimization({
        filingStatus: 'married',
        taxYear: 2025,
        marginalIncomeTaxRate: 0.28,
        includeSoli: false,
      })

      expect(result.freibetragPerChild).toBe(KINDERFREIBETRAG_CONSTANTS[2025].totalFreibetrag)
      expect(result.kindergeldInGuenstigerpruefung).toBe(3060)
      expect(result.taxSavingsFromFreibetrag).toBe(2688)
      expect(result.favorableOption).toBe('kindergeld')
      expect(result.annualTaxAdvantage).toBe(372)
    })

    it('favors Kinderfreibetrag for married parents above the threshold in 2025', () => {
      const result = calculateKinderfreibetragOptimization({
        filingStatus: 'married',
        taxYear: 2025,
        marginalIncomeTaxRate: 0.42,
        includeSoli: true,
      })

      // 9,600 * (0.42 * 1.055) = 9,600 * 0.4431 = 4,253.76
      expect(result.taxSavingsFromFreibetrag).toBe(4253.76)
      expect(result.favorableOption).toBe('kinderfreibetrag')
      expect(result.annualTaxAdvantage).toBe(1193.76)
    })

    it('uses 2026 Kinderfreibetrag + BEA (9,756 EUR) by default', () => {
      const result = calculateKinderfreibetragOptimization({
        filingStatus: 'married',
        marginalIncomeTaxRate: 0.35,
        includeSoli: false,
      })

      expect(result.taxYear).toBe(2026)
      expect(result.freibetragPerChild).toBe(9756)
      // 9,756 * 0.35 = 3,414.60 > 3,060
      expect(result.taxSavingsFromFreibetrag).toBe(3414.6)
      expect(result.favorableOption).toBe('kinderfreibetrag')
      expect(result.annualTaxAdvantage).toBe(354.6)
    })

    it('halves allowance and comparison Kindergeld for single/separated parents', () => {
      const belowThreshold = calculateKinderfreibetragOptimization({
        filingStatus: 'single',
        taxYear: 2026,
        marginalIncomeTaxRate: 0.25,
        includeSoli: false,
      })

      expect(belowThreshold.freibetragPerChild).toBe(4878)
      expect(belowThreshold.annualKindergeldTotal).toBe(3060)
      expect(belowThreshold.kindergeldInGuenstigerpruefung).toBe(1530)
      expect(belowThreshold.taxSavingsFromFreibetrag).toBe(1219.5)
      expect(belowThreshold.favorableOption).toBe('kindergeld')
      expect(belowThreshold.annualTaxAdvantage).toBe(310.5)

      const aboveThreshold = calculateKinderfreibetragOptimization({
        filingStatus: 'single',
        taxYear: 2026,
        marginalIncomeTaxRate: 0.42,
        includeSoli: true,
        churchTaxRate: 0.08,
      })

      // 4,878 * (0.42 * 1.135) = 4,878 * 0.4767 = 2,325.34
      expect(aboveThreshold.taxSavingsFromFreibetrag).toBe(2325.34)
      expect(aboveThreshold.favorableOption).toBe('kinderfreibetrag')
      expect(aboveThreshold.annualTaxAdvantage).toBe(795.34)
    })

    it('scales Kindergeld and Kinderfreibetrag linearly with number of children', () => {
      const result = calculateKinderfreibetragOptimization({
        filingStatus: 'married',
        taxYear: 2026,
        numberOfChildren: 2,
        marginalIncomeTaxRate: 0.42,
        includeSoli: false,
      })

      expect(result.totalFreibetrag).toBe(19512)
      expect(result.annualKindergeldTotal).toBe(6120)
      expect(result.taxSavingsFromFreibetrag).toBe(8195.04)
      expect(result.annualTaxAdvantage).toBe(2075.04)
    })
  })

  describe('projectChildKindergeldSavings', () => {
    it('projects 18 years of monthly Kindergeld invested at 7% p.a.', () => {
      const projection = projectChildKindergeldSavings(255, 18, 0.07)

      expect(projection.monthlyContribution).toBe(255)
      expect(projection.totalContributions).toBe(255 * 12 * 18)
      expect(projection.finalCapital).toBeGreaterThan(105000)
      expect(projection.finalCapital).toBeLessThan(112000)
      expect(projection.totalGain).toBeCloseTo(projection.finalCapital - projection.totalContributions, 2)
    })

    it('handles 0% return and 0 investment years', () => {
      const zeroReturn = projectChildKindergeldSavings(255, 10, 0)
      expect(zeroReturn.totalContributions).toBe(30600)
      expect(zeroReturn.totalGain).toBe(0)
      expect(zeroReturn.finalCapital).toBe(30600)

      const zeroYears = projectChildKindergeldSavings(255, 0, 0.07)
      expect(zeroYears.finalCapital).toBe(0)
      expect(zeroYears.totalContributions).toBe(0)
    })
  })

  describe('validation', () => {
    it('throws on invalid inputs', () => {
      expect(() =>
        calculateKinderfreibetragOptimization({
          filingStatus: 'married',
          marginalIncomeTaxRate: 1.5,
        }),
      ).toThrow()

      expect(() =>
        calculateKinderfreibetragOptimization({
          filingStatus: 'married',
          marginalIncomeTaxRate: 0.35,
          numberOfChildren: 0,
        }),
      ).toThrow()
    })
  })
})
