import { describe, expect, it } from 'vitest'
import {
  calculateYearlyDonationDeduction,
  compareDonationStrategies,
  simulateMultiYearDonations,
} from './donation-optimization'
import { getMaxDonationDeduction } from './tax-constants'

describe('donation-optimization (§ 10b EStG)', () => {
  describe('getMaxDonationDeduction', () => {
    it('returns 20% of Gesamtbetrag der Einkünfte', () => {
      expect(getMaxDonationDeduction(100000)).toBe(20000)
      expect(getMaxDonationDeduction(75000)).toBe(15000)
      expect(getMaxDonationDeduction(12345.67)).toBe(2469.13)
    })

    it('returns 0 for non-positive or non-finite income', () => {
      expect(getMaxDonationDeduction(0)).toBe(0)
      expect(getMaxDonationDeduction(-5000)).toBe(0)
      expect(getMaxDonationDeduction(Number.NaN)).toBe(0)
    })
  })

  describe('calculateYearlyDonationDeduction', () => {
    it('deducts full donation when below the 20% limit', () => {
      const result = calculateYearlyDonationDeduction({
        year: 2026,
        totalIncome: 80000,
        donationAmount: 5000,
      })

      expect(result.maxDeduction).toBe(16000)
      expect(result.deductibleAmount).toBe(5000)
      expect(result.carryForwardOut).toBe(0)
      expect(result.limitExceeded).toBe(false)
      expect(result.taxableIncomeAfterDonation).toBe(75000)
      // At 80,000 € in 2026, marginal income tax rate is 42% -> 5,000 * 0.42 = 2,100 €
      expect(result.taxSavings).toBe(2100)
      expect(result.netDonationCost).toBe(2900)
      expect(result.effectiveTaxReliefRate).toBeCloseTo(0.42, 4)
    })

    it('caps deduction at 20% of total income when donation exceeds the limit', () => {
      const result = calculateYearlyDonationDeduction({
        year: 2026,
        totalIncome: 50000,
        donationAmount: 15000,
      })

      expect(result.maxDeduction).toBe(10000)
      expect(result.deductibleAmount).toBe(10000)
      expect(result.carryForwardOut).toBe(5000)
      expect(result.limitExceeded).toBe(true)
      expect(result.taxableIncomeAfterDonation).toBe(40000)
      expect(result.taxSavings).toBeGreaterThan(0)
    })

    it('applies incoming carry-forward from prior year together with new donations', () => {
      const result = calculateYearlyDonationDeduction({
        year: 2026,
        totalIncome: 60000,
        donationAmount: 2000,
        carryForwardIn: 5000,
      })

      expect(result.maxDeduction).toBe(12000)
      expect(result.totalAvailableDonation).toBe(7000)
      expect(result.deductibleAmount).toBe(7000)
      expect(result.carryForwardOut).toBe(0)
      expect(result.limitExceeded).toBe(false)
    })

    it('supports couple planning mode (Splittingtarif) and optional Soli/church tax', () => {
      const singleResult = calculateYearlyDonationDeduction({
        year: 2026,
        totalIncome: 100000,
        donationAmount: 10000,
        planningMode: 'individual',
      })
      const coupleResult = calculateYearlyDonationDeduction({
        year: 2026,
        totalIncome: 100000,
        donationAmount: 10000,
        planningMode: 'couple',
      })
      const withExtras = calculateYearlyDonationDeduction({
        year: 2026,
        totalIncome: 150000,
        donationAmount: 10000,
        planningMode: 'individual',
        includeSolidaritaetszuschlag: true,
        churchTaxRate: 0.09,
      })

      // Single at 100k is in 42% bracket; couple at 100k (50k each) is in lower progressive zone
      expect(singleResult.taxSavings).toBeGreaterThan(coupleResult.taxSavings)
      // Adding Soli + 9% church tax increases tax savings above pure 42% income tax (4,200 €)
      expect(withExtras.taxSavings).toBeGreaterThan(4200)
    })

    it('carries forward 100% when total income is 0', () => {
      const result = calculateYearlyDonationDeduction({
        year: 2026,
        totalIncome: 0,
        donationAmount: 3000,
      })

      expect(result.maxDeduction).toBe(0)
      expect(result.deductibleAmount).toBe(0)
      expect(result.carryForwardOut).toBe(3000)
      expect(result.taxSavings).toBe(0)
    })

    it('throws on invalid negative or out-of-range inputs', () => {
      expect(() =>
        calculateYearlyDonationDeduction({ totalIncome: -100, donationAmount: 1000 }),
      ).toThrow()
      expect(() =>
        calculateYearlyDonationDeduction({ totalIncome: 50000, donationAmount: -1 }),
      ).toThrow()
      expect(() =>
        calculateYearlyDonationDeduction({ totalIncome: 50000, donationAmount: 1000, churchTaxRate: 1.5 }),
      ).toThrow()
    })
  })

  describe('simulateMultiYearDonations', () => {
    it('carries forward excess donation into the next year and deducts it there', () => {
      const simulation = simulateMultiYearDonations({
        years: [
          { year: 2025, totalIncome: 50000, donationAmount: 16000 },
          { year: 2026, totalIncome: 50000, donationAmount: 0 },
          { year: 2026, totalIncome: 50000, donationAmount: 0 },
        ],
      })

      // Year 1: max 10,000 -> deduct 10,000, carry forward 6,000
      expect(simulation.years[0].deductibleAmount).toBe(10000)
      expect(simulation.years[0].carryForwardOut).toBe(6000)

      // Year 2: carryForwardIn 6,000 <= max 10,000 -> deduct 6,000, carry forward 0
      expect(simulation.years[1].carryForwardIn).toBe(6000)
      expect(simulation.years[1].deductibleAmount).toBe(6000)
      expect(simulation.years[1].carryForwardOut).toBe(0)

      // Year 3: nothing left
      expect(simulation.years[2].deductibleAmount).toBe(0)

      expect(simulation.totalDonated).toBe(16000)
      expect(simulation.totalDeducted).toBe(16000)
      expect(simulation.remainingCarryForward).toBe(0)
      expect(simulation.totalTaxSavings).toBe(
        simulation.years[0].taxSavings + simulation.years[1].taxSavings,
      )
    })

    it('tracks remaining carry-forward if total donations exceed multi-year capacity', () => {
      const simulation = simulateMultiYearDonations({
        years: [
          { year: 2026, totalIncome: 40000, donationAmount: 20000 },
          { year: 2026, totalIncome: 40000, donationAmount: 0 },
        ],
      })

      expect(simulation.totalDeducted).toBe(16000)
      expect(simulation.remainingCarryForward).toBe(4000)
    })
  })

  describe('compareDonationStrategies', () => {
    it('shows spreading saves more tax than lump-sum when lump-sum drops into lower tax brackets', () => {
      // 80,000 € income each year:
      // Lump-sum 16,000 € in year 1 drops zvE from 80,000 € to 64,000 € (below 69,878 € 42% threshold).
      // Spreading 4,000 €/year keeps zvE at 76,000 € each year, all in the 42% bracket.
      const comparison = compareDonationStrategies({
        totalDonation: 16000,
        years: [
          { year: 2026, totalIncome: 80000 },
          { year: 2026, totalIncome: 80000 },
          { year: 2026, totalIncome: 80000 },
          { year: 2026, totalIncome: 80000 },
        ],
      })

      expect(comparison.recommendedStrategy).toBe('spread')
      expect(comparison.taxSavingsDifference).toBeGreaterThan(0)
      expect(comparison.spread.totalTaxSavings).toBeGreaterThan(comparison.lumpSum.totalTaxSavings)
      expect(comparison.spread.totalTaxSavings).toBe(6720) // 16,000 * 0.42
      expect(comparison.summary).toContain('Verteilung über 4 Jahre')
    })

    it('shows lump-sum saves more tax when year 1 has a much higher marginal tax rate', () => {
      const comparison = compareDonationStrategies({
        totalDonation: 12000,
        years: [
          { year: 2026, totalIncome: 120000 },
          { year: 2026, totalIncome: 25000 },
          { year: 2026, totalIncome: 25000 },
        ],
      })

      expect(comparison.recommendedStrategy).toBe('lump-sum')
      expect(comparison.taxSavingsDifference).toBeLessThan(0)
      expect(comparison.lumpSum.totalTaxSavings).toBeGreaterThan(comparison.spread.totalTaxSavings)
      expect(comparison.summary).toContain('Einmalspende')
    })

    it('reports equal when both strategies yield the same tax savings', () => {
      const comparison = compareDonationStrategies({
        totalDonation: 4000,
        years: [
          { year: 2026, totalIncome: 10000 },
          { year: 2026, totalIncome: 10000 },
        ],
      })

      expect(comparison.recommendedStrategy).toBe('equal')
      expect(comparison.taxSavingsDifference).toBe(0)
      expect(comparison.absoluteAdvantage).toBe(0)
    })

    it('throws when years array is empty', () => {
      expect(() =>
        compareDonationStrategies({ totalDonation: 1000, years: [] }),
      ).toThrow()
    })
  })
})
