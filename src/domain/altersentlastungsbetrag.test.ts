import { describe, it, expect } from 'vitest'
import {
  calculateAltersentlastungsbetrag,
  getAltersentlastungsbetragCohortYear,
  getAltersentlastungsbetragRate,
  isAltersentlastungsbetragEligibleIncomeType,
} from './altersentlastungsbetrag'

describe('Altersentlastungsbetrag (§ 24a EStG)', () => {
  describe('getAltersentlastungsbetragCohortYear', () => {
    it('returns the calendar year following the 64th birthday (birthYear + 65)', () => {
      // Turns 64 in 2025 -> cohort year is 2026
      expect(getAltersentlastungsbetragCohortYear(1961)).toBe(2026)
      // Turns 64 in 2024 -> cohort year is 2025
      expect(getAltersentlastungsbetragCohortYear(1960)).toBe(2025)
    })
  })

  describe('getAltersentlastungsbetragRate (§ 24a EStG table incl. Wachstumschancengesetz)', () => {
    it('returns 40.0% / 1,900 € for cohort years up to 2005', () => {
      expect(getAltersentlastungsbetragRate(2000)).toEqual({ cohortYear: 2000, percentage: 40.0, maxAmount: 1900 })
      expect(getAltersentlastungsbetragRate(2005)).toEqual({ cohortYear: 2005, percentage: 40.0, maxAmount: 1900 })
    })

    it('decreases by 1.6 percentage points and 76 € per year from 2006 to 2020', () => {
      expect(getAltersentlastungsbetragRate(2006)).toEqual({ cohortYear: 2006, percentage: 38.4, maxAmount: 1824 })
      expect(getAltersentlastungsbetragRate(2020)).toEqual({ cohortYear: 2020, percentage: 16.0, maxAmount: 760 })
    })

    it('decreases by 0.8 percentage points and 38 € per year from 2021 to 2022', () => {
      expect(getAltersentlastungsbetragRate(2021)).toEqual({ cohortYear: 2021, percentage: 15.2, maxAmount: 722 })
      expect(getAltersentlastungsbetragRate(2022)).toEqual({ cohortYear: 2022, percentage: 14.4, maxAmount: 684 })
    })

    it('decreases by 0.4 percentage points and 19 € per year from 2023 to 2057 (Wachstumschancengesetz)', () => {
      expect(getAltersentlastungsbetragRate(2023)).toEqual({ cohortYear: 2023, percentage: 14.0, maxAmount: 665 })
      expect(getAltersentlastungsbetragRate(2024)).toEqual({ cohortYear: 2024, percentage: 13.6, maxAmount: 646 })
      expect(getAltersentlastungsbetragRate(2025)).toEqual({ cohortYear: 2025, percentage: 13.2, maxAmount: 627 })
      expect(getAltersentlastungsbetragRate(2026)).toEqual({ cohortYear: 2026, percentage: 12.8, maxAmount: 608 })
      expect(getAltersentlastungsbetragRate(2057)).toEqual({ cohortYear: 2057, percentage: 0.4, maxAmount: 19 })
    })

    it('reaches 0.0% / 0 € in 2058 and later', () => {
      expect(getAltersentlastungsbetragRate(2058)).toEqual({ cohortYear: 2058, percentage: 0, maxAmount: 0 })
      expect(getAltersentlastungsbetragRate(2065)).toEqual({ cohortYear: 2065, percentage: 0, maxAmount: 0 })
    })
  })

  describe('calculateAltersentlastungsbetrag', () => {
    it('applies deduction from the year after turning 64 (person turning 64 in 2025)', () => {
      const birthYear = 1961 // Turns 64 in 2025

      // In 2025 (year of 64th birthday): not yet eligible
      const result2025 = calculateAltersentlastungsbetrag(10000, birthYear, 2025)
      expect(result2025).toEqual({
        isEligible: false,
        cohortYear: 2026,
        percentage: 0,
        maxAmount: 0,
        eligibleIncome: 10000,
        deduction: 0,
      })

      // In 2026 (year after 64th birthday): cohort 2026 -> 12.8%, max 608 €
      const result2026Low = calculateAltersentlastungsbetrag(3000, birthYear, 2026)
      expect(result2026Low.isEligible).toBe(true)
      expect(result2026Low.percentage).toBe(12.8)
      expect(result2026Low.maxAmount).toBe(608)
      expect(result2026Low.deduction).toBeCloseTo(384, 2) // 3000 * 12.8%

      // Capped at 608 € for higher income
      const result2026High = calculateAltersentlastungsbetrag(10000, birthYear, 2026)
      expect(result2026High.deduction).toBe(608)
    })

    it('keeps the first year cohort percentage and maxAmount constant for all later years', () => {
      const birthYear = 1961 // Cohort 2026: 12.8%, max 608 €

      const result2026 = calculateAltersentlastungsbetrag(10000, birthYear, 2026)
      const result2030 = calculateAltersentlastungsbetrag(10000, birthYear, 2030)
      const result2040 = calculateAltersentlastungsbetrag(10000, birthYear, 2040)

      expect(result2030.percentage).toBe(result2026.percentage)
      expect(result2030.maxAmount).toBe(result2026.maxAmount)
      expect(result2030.deduction).toBe(608)

      expect(result2040.percentage).toBe(12.8)
      expect(result2040.maxAmount).toBe(608)
      expect(result2040.deduction).toBe(608)
    })

    it('returns 0 deduction when eligibleIncome is zero or negative', () => {
      expect(calculateAltersentlastungsbetrag(0, 1961, 2026).deduction).toBe(0)
      expect(calculateAltersentlastungsbetrag(-5000, 1961, 2026).deduction).toBe(0)
      expect(calculateAltersentlastungsbetrag(-5000, 1961, 2026).eligibleIncome).toBe(0)
    })
  })

  describe('isAltersentlastungsbetragEligibleIncomeType', () => {
    it('allows non-pension taxable income types', () => {
      expect(isAltersentlastungsbetragEligibleIncomeType('rental')).toBe(true)
      expect(isAltersentlastungsbetragEligibleIncomeType('business')).toBe(true)
      expect(isAltersentlastungsbetragEligibleIncomeType('other')).toBe(true)
      expect(isAltersentlastungsbetragEligibleIncomeType('investment')).toBe(true)
    })

    it('excludes pension and tax-free income types', () => {
      expect(isAltersentlastungsbetragEligibleIncomeType('pension')).toBe(false)
      expect(isAltersentlastungsbetragEligibleIncomeType('bu_rente')).toBe(false)
      expect(isAltersentlastungsbetragEligibleIncomeType('ruerup_rente')).toBe(false)
      expect(isAltersentlastungsbetragEligibleIncomeType('riester_rente')).toBe(false)
      expect(isAltersentlastungsbetragEligibleIncomeType('kindergeld')).toBe(false)
      expect(isAltersentlastungsbetragEligibleIncomeType('elterngeld')).toBe(false)
    })
  })
})
