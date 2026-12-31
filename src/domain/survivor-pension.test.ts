import { describe, it, expect } from 'vitest'
import {
  SURVIVOR_PENSION_INCOME_OFFSET_RATE,
  SURVIVOR_PENSION_RATE,
  calculateFolgerenteBesteuerungsanteil,
  calculateSurvivorPension,
  calculateSurvivorPensionFreibetrag,
  getAktuellerRentenwert,
} from './survivor-pension'
import { calculateBesteuerungsanteil } from './statutory-pension'

describe('Witwenrente (§ 46 SGB VI) with income offset (§ 97 SGB VI)', () => {
  it('uses 55 % of the pension of the partner and an offset rate of 40 %', () => {
    expect(SURVIVOR_PENSION_RATE).toBe(0.55)
    expect(SURVIVOR_PENSION_INCOME_OFFSET_RATE).toBe(0.4)
  })

  describe('Rentenwert and Freibetrag', () => {
    it('reads the Rentenwert of the year from the table', () => {
      expect(getAktuellerRentenwert(2025)).toBeCloseTo(40.79, 2)
      expect(getAktuellerRentenwert(2026)).toBeCloseTo(42.52, 2)
    })

    it('keeps the last known Rentenwert for later years without growth rate', () => {
      expect(getAktuellerRentenwert(2030)).toBe(getAktuellerRentenwert(2026))
    })

    it('grows the last known Rentenwert with the given rate for later years', () => {
      expect(getAktuellerRentenwert(2028, 0.02)).toBeCloseTo(getAktuellerRentenwert(2026) * 1.02 ** 2, 6)
    })

    it('rounds a fractional year down before the table lookup', () => {
      expect(getAktuellerRentenwert(2025.5)).toBeCloseTo(40.79, 2)
    })

    it('never lowers the Rentenwert with a negative growth rate', () => {
      expect(getAktuellerRentenwert(2030, -0.05)).toBe(getAktuellerRentenwert(2026))
    })

    it('uses the first known Rentenwert for earlier years', () => {
      expect(getAktuellerRentenwert(2000)).toBe(getAktuellerRentenwert(2023))
    })

    it('computes the Freibetrag as 26.4 times the Rentenwert', () => {
      expect(calculateSurvivorPensionFreibetrag({ year: 2025 })).toBeCloseTo(26.4 * 40.79, 6)
    })

    it('adds 5.6 times the Rentenwert for each child', () => {
      const withoutChild = calculateSurvivorPensionFreibetrag({ year: 2026 })
      const withTwoChildren = calculateSurvivorPensionFreibetrag({ year: 2026, numberOfChildren: 2 })
      expect(withTwoChildren - withoutChild).toBeCloseTo(2 * 5.6 * 42.52, 6)
    })
  })

  describe('survivor pension amount', () => {
    it('pays 55 % of the partner pension without own income', () => {
      const result = calculateSurvivorPension({ partnerMonthlyPension: 2000, ownNetMonthlyIncome: 0, year: 2026 })
      expect(result.grossBeforeOffsetMonthly).toBeCloseTo(1100, 6)
      expect(result.offsetMonthly).toBe(0)
      expect(result.survivorPensionMonthly).toBeCloseTo(1100, 6)
    })

    it('keeps the full pension when the own income stays below the Freibetrag', () => {
      const freibetrag = calculateSurvivorPensionFreibetrag({ year: 2026 })
      const result = calculateSurvivorPension({
        partnerMonthlyPension: 2000,
        ownNetMonthlyIncome: freibetrag,
        year: 2026,
      })
      expect(result.offsetMonthly).toBe(0)
      expect(result.survivorPensionMonthly).toBeCloseTo(1100, 6)
    })

    it('reduces the pension by 40 % of the own net income above the Freibetrag', () => {
      const freibetrag = 26.4 * 42.52
      const result = calculateSurvivorPension({ partnerMonthlyPension: 2000, ownNetMonthlyIncome: 2000, year: 2026 })
      expect(result.freibetragMonthly).toBeCloseTo(freibetrag, 6)
      expect(result.incomeAboveFreibetragMonthly).toBeCloseTo(2000 - freibetrag, 6)
      expect(result.offsetMonthly).toBeCloseTo(0.4 * (2000 - freibetrag), 6)
      expect(result.survivorPensionMonthly).toBeCloseTo(1100 - 0.4 * (2000 - freibetrag), 6)
    })

    it('raises the Freibetrag for children and so lowers the offset', () => {
      const noChild = calculateSurvivorPension({ partnerMonthlyPension: 2000, ownNetMonthlyIncome: 2000, year: 2026 })
      const oneChild = calculateSurvivorPension({
        partnerMonthlyPension: 2000,
        ownNetMonthlyIncome: 2000,
        year: 2026,
        numberOfChildren: 1,
      })
      expect(oneChild.offsetMonthly).toBeCloseTo(noChild.offsetMonthly - 0.4 * 5.6 * 42.52, 6)
    })

    it('never pays a negative pension', () => {
      const result = calculateSurvivorPension({ partnerMonthlyPension: 1000, ownNetMonthlyIncome: 6000, year: 2026 })
      expect(result.survivorPensionMonthly).toBe(0)
    })

    it('treats negative inputs as zero', () => {
      const result = calculateSurvivorPension({ partnerMonthlyPension: -500, ownNetMonthlyIncome: -100, year: 2026 })
      expect(result.survivorPensionMonthly).toBe(0)
      expect(result.offsetMonthly).toBe(0)
    })
  })

  describe('Besteuerungsanteil of a Folgerente (§ 22 EStG)', () => {
    it('takes the percentage of the first pension of the partner', () => {
      expect(calculateFolgerenteBesteuerungsanteil(2015)).toBe(70)
    })

    it('does not use the start year of the survivor pension', () => {
      expect(calculateFolgerenteBesteuerungsanteil(2015)).not.toBe(calculateBesteuerungsanteil(2030))
    })

    it('uses the start year of the survivor pension when the partner died before the first pension', () => {
      expect(calculateFolgerenteBesteuerungsanteil(2040, 2030)).toBe(calculateBesteuerungsanteil(2030))
    })

    it('keeps the partner start year when it is not later than the survivor start year', () => {
      expect(calculateFolgerenteBesteuerungsanteil(2015, 2030)).toBe(70)
    })

    it('rises with a later first pension of the partner', () => {
      expect(calculateFolgerenteBesteuerungsanteil(2030)).toBe(calculateBesteuerungsanteil(2030))
    })
  })
})
