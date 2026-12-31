import { describe, expect, it } from 'vitest'
import {
  WOHNUNGSBAUPRAEMIE_CONSTANTS,
  calculateWohnungsbaupraemie,
  createDefaultWohnungsbaupraemieInput,
  getWohnungsbaupraemieIncomeLimit,
  getWohnungsbaupraemieMaxSavings,
  projectWohnungsbaupraemie,
} from './wohnungsbaupraemie'

describe('wohnungsbaupraemie', () => {
  describe('limits and constants', () => {
    it('returns statutory limits for individual and couple filing', () => {
      expect(getWohnungsbaupraemieIncomeLimit('individual')).toBe(35_000)
      expect(getWohnungsbaupraemieIncomeLimit('couple')).toBe(70_000)
      expect(getWohnungsbaupraemieMaxSavings('individual')).toBe(700)
      expect(getWohnungsbaupraemieMaxSavings('couple')).toBe(1_400)
      expect(WOHNUNGSBAUPRAEMIE_CONSTANTS.RATE).toBe(0.1)
    })
  })

  describe('calculateWohnungsbaupraemie', () => {
    it('calculates 10% bonus up to 70 EUR for eligible single filers', () => {
      const result = calculateWohnungsbaupraemie({
        annualSavings: 700,
        taxableIncome: 35_000,
        filingMode: 'individual',
      })

      expect(result.isEligible).toBe(true)
      expect(result.isIncomeEligible).toBe(true)
      expect(result.meetsMinimumSavings).toBe(true)
      expect(result.eligibleSavings).toBe(700)
      expect(result.annualBonus).toBe(70)
    })

    it('caps eligible savings at 700 EUR for individuals and 1,400 EUR for couples', () => {
      const single = calculateWohnungsbaupraemie({
        annualSavings: 1_200,
        taxableIncome: 25_000,
        filingMode: 'individual',
      })
      expect(single.eligibleSavings).toBe(700)
      expect(single.annualBonus).toBe(70)

      const couple = calculateWohnungsbaupraemie({
        annualSavings: 2_000,
        taxableIncome: 65_000,
        filingMode: 'couple',
      })
      expect(couple.isEligible).toBe(true)
      expect(couple.eligibleSavings).toBe(1_400)
      expect(couple.annualBonus).toBe(140)
    })

    it('returns zero bonus when taxable income exceeds statutory limit', () => {
      const single = calculateWohnungsbaupraemie({
        annualSavings: 700,
        taxableIncome: 35_001,
        filingMode: 'individual',
      })
      expect(single.isIncomeEligible).toBe(false)
      expect(single.isEligible).toBe(false)
      expect(single.annualBonus).toBe(0)

      const couple = calculateWohnungsbaupraemie({
        annualSavings: 1_400,
        taxableIncome: 70_001,
        filingMode: 'couple',
      })
      expect(couple.isIncomeEligible).toBe(false)
      expect(couple.isEligible).toBe(false)
      expect(couple.annualBonus).toBe(0)
    })

    it('returns zero bonus when annual savings are below the 50 EUR minimum', () => {
      const belowMin = calculateWohnungsbaupraemie({
        annualSavings: 49.99,
        taxableIncome: 20_000,
        filingMode: 'individual',
      })
      expect(belowMin.meetsMinimumSavings).toBe(false)
      expect(belowMin.isEligible).toBe(false)
      expect(belowMin.annualBonus).toBe(0)

      const atMin = calculateWohnungsbaupraemie({
        annualSavings: 50,
        taxableIncome: 20_000,
        filingMode: 'individual',
      })
      expect(atMin.meetsMinimumSavings).toBe(true)
      expect(atMin.isEligible).toBe(true)
      expect(atMin.annualBonus).toBe(5)
    })
  })

  describe('projectWohnungsbaupraemie', () => {
    it('projects cumulative contributions, bonuses, interest, and final capital', () => {
      const defaults = createDefaultWohnungsbaupraemieInput()
      const projection = projectWohnungsbaupraemie(defaults)

      expect(projection.years).toBe(7)
      expect(projection.totalOwnContributions).toBe(4_900)
      expect(projection.totalBonus).toBe(490)
      expect(projection.totalInterest).toBeGreaterThan(0)
      expect(projection.finalCapital).toBeCloseTo(
        projection.totalOwnContributions + projection.totalBonus + projection.totalInterest,
        2,
      )
    })
  })
})
