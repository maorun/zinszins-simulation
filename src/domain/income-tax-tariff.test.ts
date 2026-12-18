import { describe, it, expect } from 'vitest'
import { calculateIncomeTax, getIncomeTaxTariff, INCOME_TAX_TARIFFS, LATEST_TARIFF_YEAR } from '@domain/income-tax-tariff'
import { calculateGermanIncomeTax, calculateProgressionRate } from '@domain/progressionsvorbehalt'
import { calculateGermanIncomeTax as calculateSeveranceIncomeTax, calculateSeveranceTax } from '@domain/abfindung'
import { calculatePartTimeNetIncome, DEFAULT_SOCIAL_SECURITY_RATES } from '@domain/part-time-retirement-work'
import { calculateProgressiveTax } from '@domain/steuer'

/** Solidaritätszuschlag of abfindung.ts: Freigrenze 16,956 €, Gleitzone up to 31,518 €, 5.5 % above */
function expectedSoli(incomeTax: number): number {
  if (incomeTax <= 16956) return 0
  if (incomeTax <= 31518) return (incomeTax - 16956) * 0.119
  return incomeTax * 0.055
}

/**
 * Reference values are the hand calculation of the § 32a EStG formulas
 * (zu versteuerndes Einkommen rounded down, tax rounded down).
 * The 2026 coefficients match the text on gesetze-im-internet.de.
 */
describe('income tax tariff per year (§ 32a EStG)', () => {
  describe('getIncomeTaxTariff', () => {
    it('selects the tariff of the given year', () => {
      expect(getIncomeTaxTariff(2024).grundfreibetrag).toBe(11784)
      expect(getIncomeTaxTariff(2025).grundfreibetrag).toBe(12096)
      expect(getIncomeTaxTariff(2026).grundfreibetrag).toBe(12348)
    })

    it('uses the latest tariff for later years and without a year', () => {
      expect(getIncomeTaxTariff(2031)).toBe(INCOME_TAX_TARIFFS[INCOME_TAX_TARIFFS.length - 1])
      expect(getIncomeTaxTariff()).toBe(getIncomeTaxTariff(2026))
    })

    it('uses the first tariff for earlier years', () => {
      expect(getIncomeTaxTariff(2020)).toBe(getIncomeTaxTariff(2024))
    })
  })

  describe('calculateIncomeTax', () => {
    it.each([
      // [year, income, expected tax]
      [2024, 20000, 1725],
      [2024, 60000, 14646],
      [2024, 300000, 116028],
      [2025, 20000, 1639],
      [2025, 60000, 14415],
      [2025, 300000, 115753],
      [2026, 20000, 1570],
      [2026, 60000, 14233],
      [2026, 300000, 115529],
    ])('year %i, income %i gives %i', (year, income, expected) => {
      expect(calculateIncomeTax(income, year)).toBe(expected)
    })

    it('gives different tax for the same income in different years', () => {
      const tax2024 = calculateIncomeTax(30000, 2024)
      const tax2025 = calculateIncomeTax(30000, 2025)
      const tax2026 = calculateIncomeTax(30000, 2026)
      expect(tax2024).toBeGreaterThan(tax2025)
      expect(tax2025).toBeGreaterThan(tax2026)
    })

    it('gives zero tax up to the Grundfreibetrag of the year', () => {
      expect(calculateIncomeTax(11784, 2024)).toBe(0)
      expect(calculateIncomeTax(12096, 2025)).toBe(0)
      expect(calculateIncomeTax(12348, 2026)).toBe(0)
      expect(calculateIncomeTax(-500, 2026)).toBe(0)
    })

    it('is continuous at the zone limits (step of at most 1 euro per euro of income)', () => {
      for (const tariff of INCOME_TAX_TARIFFS) {
        for (const limit of [tariff.zone2Limit, tariff.zone3Limit, tariff.zone4Limit]) {
          const diff = calculateIncomeTax(limit + 1, tariff.year) - calculateIncomeTax(limit, tariff.year)
          expect(diff).toBeGreaterThanOrEqual(0)
          expect(diff).toBeLessThanOrEqual(1)
        }
      }
    })

    it('rounds the taxable income down to full euros', () => {
      expect(calculateIncomeTax(60000.99, 2026)).toBe(calculateIncomeTax(60000, 2026))
    })

    it('uses the latest tariff when the year is not finite', () => {
      expect(getIncomeTaxTariff(NaN)).toBe(getIncomeTaxTariff(LATEST_TARIFF_YEAR))
      expect(getIncomeTaxTariff(Infinity)).toBe(getIncomeTaxTariff(LATEST_TARIFF_YEAR))
      expect(calculateIncomeTax(60000, NaN)).toBe(calculateIncomeTax(60000, 2026))
    })

    it('gives the top-zone tax for Infinity income and 0 for NaN income', () => {
      expect(calculateIncomeTax(Infinity, 2026)).toBe(Infinity)
      expect(calculateIncomeTax(NaN, 2026)).toBe(0)
      expect(calculateIncomeTax(-Infinity, 2026)).toBe(0)
    })

    it.each([
      // [year, limit, expected tax at the limit, expected tax at limit + 1 euro]
      [2024, 11784, 0, 0],
      [2024, 17005, 991, 991],
      [2024, 66760, 17402, 17403],
      [2024, 277825, 106050, 106050],
      [2025, 12096, 0, 0],
      [2025, 17443, 1015, 1015],
      [2025, 68480, 17849, 17850],
      [2025, 277825, 105774, 105775],
      [2026, 12348, 0, 0],
      [2026, 17799, 1034, 1035],
      [2026, 69878, 18213, 18213],
      [2026, 277825, 105550, 105551],
    ])('year %i has the exact tax at the zone limit %i', (year, limit, atLimit, aboveLimit) => {
      expect(calculateIncomeTax(limit, year)).toBe(atLimit)
      expect(calculateIncomeTax(limit + 1, year)).toBe(aboveLimit)
    })
  })

  describe('one tariff for all callers', () => {
    it('gives the same tax in progressionsvorbehalt.ts, abfindung.ts and steuer.ts', () => {
      for (const income of [20000, 60000, 300000]) {
        const expected = calculateIncomeTax(income, 2026)
        expect(calculateGermanIncomeTax(income, 2026)).toBe(expected)
        expect(calculateProgressiveTax(income, 0, 0, 2026).totalTax).toBe(expected)
        // abfindung.ts adds the Solidaritätszuschlag on top of the income tax
        const withSoli = calculateSeveranceIncomeTax(income, 2026)
        expect(withSoli).toBe(expected + expectedSoli(expected))
      }
    })

    it('uses the exact formula in the Progressionsvorbehalt rate', () => {
      // No progression income: the rate equals tax / income of the exact tariff
      expect(calculateProgressionRate(60000, 0, 2026)).toBeCloseTo(14233 / 60000, 10)
    })

    it('uses the tariff of the severance year in the Fünftelregelung', () => {
      const base = { enabled: true, severanceAmount: 50000, annualGrossIncome: 40000 }
      const tax2024 = calculateSeveranceTax({ ...base, severanceYear: 2024 }).fuenftelregelungIncomeTax
      const tax2026 = calculateSeveranceTax({ ...base, severanceYear: 2026 }).fuenftelregelungIncomeTax
      expect(tax2024).toBeGreaterThan(tax2026)
    })

    it('uses the exact tariff for part-time retirement income tax', () => {
      // 2026 tariff, Grundfreibetrag 12,348: taxable income after social security is 16,000 + 2,000
      const result = calculatePartTimeNetIncome(
        20000,
        0,
        12348,
        { ...DEFAULT_SOCIAL_SECURITY_RATES, healthInsuranceRate: 0.1, careInsuranceRate: 0, childlessSurcharge: 0 },
        false,
        2026,
      )
      expect(result.incomeTax).toBe(calculateIncomeTax(18000, 2026))
    })
  })
})
