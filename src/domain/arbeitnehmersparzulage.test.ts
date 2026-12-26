import { describe, it, expect } from 'vitest'
import {
  ARBEITNEHMERSPARZULAGE_CONSTANTS,
  calculateArbeitnehmersparzulage,
  calculateTotalArbeitnehmersparzulage,
  getArbeitnehmersparzulageIncomeLimit,
  isEligibleForArbeitnehmersparzulage,
} from './arbeitnehmersparzulage'

describe('arbeitnehmersparzulage', () => {
  describe('getArbeitnehmersparzulageIncomeLimit', () => {
    it('returns 40,000 EUR for individual planning mode', () => {
      expect(getArbeitnehmersparzulageIncomeLimit('individual')).toBe(40_000)
      expect(getArbeitnehmersparzulageIncomeLimit()).toBe(40_000)
    })

    it('returns 80,000 EUR for couple planning mode', () => {
      expect(getArbeitnehmersparzulageIncomeLimit('couple')).toBe(80_000)
    })
  })

  describe('isEligibleForArbeitnehmersparzulage', () => {
    it('returns true when taxable income is below or equal to limit', () => {
      expect(isEligibleForArbeitnehmersparzulage(35_000, 'individual')).toBe(true)
      expect(isEligibleForArbeitnehmersparzulage(40_000, 'individual')).toBe(true)
      expect(isEligibleForArbeitnehmersparzulage(75_000, 'couple')).toBe(true)
      expect(isEligibleForArbeitnehmersparzulage(80_000, 'couple')).toBe(true)
    })

    it('returns false when taxable income exceeds limit', () => {
      expect(isEligibleForArbeitnehmersparzulage(40_001, 'individual')).toBe(false)
      expect(isEligibleForArbeitnehmersparzulage(80_001, 'couple')).toBe(false)
    })

    it('defaults to eligible when taxable income is omitted', () => {
      expect(isEligibleForArbeitnehmersparzulage(undefined, 'individual')).toBe(true)
      expect(isEligibleForArbeitnehmersparzulage(undefined, 'couple')).toBe(true)
    })
  })

  describe('calculateArbeitnehmersparzulage', () => {
    it('calculates 80 EUR bonus for 400 EUR VL below the single income limit', () => {
      const result = calculateArbeitnehmersparzulage({
        annualVlAmount: 400,
        taxableIncome: 35_000,
        planningMode: 'individual',
      })

      expect(result.annualBonus).toBe(80)
      expect(result.eligibleVlAmount).toBe(400)
      expect(result.isEligible).toBe(true)
      expect(result.incomeLimit).toBe(40_000)
      expect(result.rate).toBe(ARBEITNEHMERSPARZULAGE_CONSTANTS.RATE)
    })

    it('calculates 0 EUR bonus above the single income limit', () => {
      const result = calculateArbeitnehmersparzulage({
        annualVlAmount: 400,
        taxableIncome: 45_000,
        planningMode: 'individual',
      })

      expect(result.annualBonus).toBe(0)
      expect(result.eligibleVlAmount).toBe(0)
      expect(result.isEligible).toBe(false)
      expect(result.incomeLimit).toBe(40_000)
    })

    it('calculates 80 EUR bonus for 400 EUR VL at exact income limit (40,000 EUR single / 80,000 EUR couple)', () => {
      const singleAtLimit = calculateArbeitnehmersparzulage({
        annualVlAmount: 400,
        taxableIncome: 40_000,
        planningMode: 'individual',
      })
      expect(singleAtLimit.annualBonus).toBe(80)
      expect(singleAtLimit.isEligible).toBe(true)

      const coupleAtLimit = calculateArbeitnehmersparzulage({
        annualVlAmount: 400,
        taxableIncome: 80_000,
        planningMode: 'couple',
      })
      expect(coupleAtLimit.annualBonus).toBe(80)
      expect(coupleAtLimit.isEligible).toBe(true)
    })

    it('applies 80,000 EUR income limit for couples', () => {
      const eligibleCouple = calculateArbeitnehmersparzulage({
        annualVlAmount: 400,
        taxableIncome: 65_000,
        planningMode: 'couple',
      })
      expect(eligibleCouple.annualBonus).toBe(80)
      expect(eligibleCouple.isEligible).toBe(true)
      expect(eligibleCouple.incomeLimit).toBe(80_000)

      const ineligibleCouple = calculateArbeitnehmersparzulage({
        annualVlAmount: 400,
        taxableIncome: 85_000,
        planningMode: 'couple',
      })
      expect(ineligibleCouple.annualBonus).toBe(0)
      expect(ineligibleCouple.isEligible).toBe(false)
    })

    it('caps eligible VL at 400 EUR per year (max 80 EUR bonus)', () => {
      const result = calculateArbeitnehmersparzulage({
        annualVlAmount: 600,
        taxableIncome: 30_000,
        planningMode: 'individual',
      })

      expect(result.annualVlAmount).toBe(600)
      expect(result.eligibleVlAmount).toBe(400)
      expect(result.annualBonus).toBe(80)
    })

    it('calculates 20% bonus proportionally for VL amounts below 400 EUR', () => {
      const result = calculateArbeitnehmersparzulage({
        annualVlAmount: 250,
        taxableIncome: 30_000,
      })

      expect(result.eligibleVlAmount).toBe(250)
      expect(result.annualBonus).toBe(50)
    })

    it('returns 0 EUR bonus for zero or negative VL amounts', () => {
      expect(calculateArbeitnehmersparzulage({ annualVlAmount: 0, taxableIncome: 30_000 }).annualBonus).toBe(0)
      expect(calculateArbeitnehmersparzulage({ annualVlAmount: -100, taxableIncome: 30_000 }).annualBonus).toBe(0)
      expect(calculateArbeitnehmersparzulage({ annualVlAmount: Number.NaN, taxableIncome: 30_000 }).annualBonus).toBe(0)
    })
  })

  describe('calculateTotalArbeitnehmersparzulage', () => {
    it('calculates cumulative bonus over multiple years', () => {
      expect(calculateTotalArbeitnehmersparzulage(400, 7, 35_000, 'individual')).toBe(560)
      expect(calculateTotalArbeitnehmersparzulage(400, 7, 45_000, 'individual')).toBe(0)
      expect(calculateTotalArbeitnehmersparzulage(400, 0, 35_000, 'individual')).toBe(0)
    })
  })
})
