import { describe, it, expect } from 'vitest'
import { calculateIncomeTax, getIncomeTaxTariff, INCOME_TAX_TARIFFS } from '@domain/income-tax-tariff'
import { calculateGermanIncomeTax, calculateProgressionRate } from '@domain/progressionsvorbehalt'
import { calculateGermanIncomeTax as calculateSeveranceIncomeTax, calculateSeveranceTax } from '@domain/abfindung'
import { calculatePartTimeNetIncome, DEFAULT_SOCIAL_SECURITY_RATES } from '@domain/part-time-retirement-work'
import { calculateProgressiveTax } from '@domain/steuer'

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

    it('shifts the tariff for a custom Grundfreibetrag', () => {
      // 2026 tariff with a Grundfreibetrag of 11,604 euro: income is raised by 744 euro.
      expect(calculateIncomeTax(20000, 2026, 11604)).toBe(calculateIncomeTax(20744, 2026))
    })
  })

  describe('one tariff for all callers', () => {
    it('gives the same tax in progressionsvorbehalt.ts, abfindung.ts and steuer.ts', () => {
      for (const income of [20000, 60000, 300000]) {
        const expected = calculateIncomeTax(income, 2026)
        expect(calculateGermanIncomeTax(income, undefined, 2026)).toBe(expected)
        expect(calculateProgressiveTax(income, 0, 0, undefined, 2026).totalTax).toBe(expected)
        // abfindung.ts adds the Solidaritätszuschlag on top of the income tax
        const withSoli = calculateSeveranceIncomeTax(income, 2026)
        expect(withSoli).toBeGreaterThanOrEqual(expected)
      }
    })

    it('uses the exact formula in the Progressionsvorbehalt rate', () => {
      // No progression income: the rate equals tax / income of the exact tariff
      expect(calculateProgressionRate(60000, 0, undefined, 2026)).toBeCloseTo(14233 / 60000, 10)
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
