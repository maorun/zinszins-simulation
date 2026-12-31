import { describe, test, expect } from 'vitest'
import {
  calculateVorabpauschale,
  calculateSteuerOnVorabpauschale,
  calculateVorabpauschaleDetailed,
  calculateProgressiveTax,
  calculateProgressiveTaxOnVorabpauschale,
  performGuenstigerPruefung,
  getGrundfreibetragForPlanningMode,
  inferGrundfreibetragManuell,
  isStandardGrundfreibetragValue,
  resolveGrundfreibetragManuell,
} from './steuer'
import { calculateIncomeTax } from './income-tax-tariff'

describe('Steuer (Tax) Calculations - New', () => {
  describe('calculateVorabpauschale', () => {
    test('should calculate vorabpauschale correctly when gain is higher than basisertrag', () => {
      // Basisertrag = 10000 * 0.0255 * 0.7 = 178.5
      // Gain = 11000 - 10000 = 1000
      // Vorabpauschale should be the lesser amount, i.e., 178.5
      const vorabpauschale = calculateVorabpauschale(10000, 11000, 0.0255)
      expect(vorabpauschale).toBeCloseTo(178.5)
    })

    test('should be capped at the actual gain if it is lower than basisertrag', () => {
      // Basisertrag = 10000 * 0.0255 * 0.7 = 178.5
      // Gain = 10100 - 10000 = 100
      // Vorabpauschale should be capped at the gain, i.e., 100
      const vorabpauschale = calculateVorabpauschale(10000, 10100, 0.0255)
      expect(vorabpauschale).toBe(100)
    })

    test('should be zero if there is a loss', () => {
      // Gain is negative
      const vorabpauschale = calculateVorabpauschale(10000, 9000, 0.0255)
      expect(vorabpauschale).toBe(0)
    })

    test('should handle partial year calculations correctly', () => {
      // Basisertrag for full year = 178.5
      // For 6 months, it should be half
      const vorabpauschale = calculateVorabpauschale(10000, 11000, 0.0255, 6)
      expect(vorabpauschale).toBeCloseTo(178.5 / 2)
    })
  })

  describe('calculateSteuerOnVorabpauschale', () => {
    const VORABPAUSCHALE_AMOUNT = 100
    const TAX_RATE = 0.26375
    const TEILFREISTELLUNG_30 = 0.3

    test('should calculate basic tax correctly', () => {
      // Tax = 100 * 0.26375 * (1 - 0.3) = 18.4625
      const tax = calculateSteuerOnVorabpauschale(VORABPAUSCHALE_AMOUNT, TAX_RATE, TEILFREISTELLUNG_30)
      expect(tax).toBeCloseTo(18.4625)
    })

    test('should calculate correctly with no Teilfreistellung', () => {
      // Tax = 100 * 0.26375 * 1 = 26.375
      const tax = calculateSteuerOnVorabpauschale(VORABPAUSCHALE_AMOUNT, TAX_RATE, 0)
      expect(tax).toBe(26.375)
    })

    test('should be zero if vorabpauschale is zero or negative', () => {
      const tax1 = calculateSteuerOnVorabpauschale(0, TAX_RATE, TEILFREISTELLUNG_30)
      const tax2 = calculateSteuerOnVorabpauschale(-100, TAX_RATE, TEILFREISTELLUNG_30)
      expect(tax1).toBe(0)
      expect(tax2).toBe(0)
    })
  })

  describe('calculateVorabpauschaleDetailed', () => {
    test('should return detailed breakdown of Vorabpauschale calculation', () => {
      const startkapital = 10000
      const endkapital = 11000
      const basiszins = 0.0255
      const steuerlast = 0.26375
      const teilfreistellung = 0.3

      const details = calculateVorabpauschaleDetailed(
        startkapital,
        endkapital,
        basiszins,
        12,
        steuerlast,
        teilfreistellung,
      )

      expect(details.basiszins).toBe(0.0255)
      expect(details.jahresgewinn).toBe(1000)
      expect(details.anteilImJahr).toBe(12)
      expect(details.basisertrag).toBeCloseTo(178.5) // 10000 * 0.0255 * 0.7
      expect(details.vorabpauschaleAmount).toBeCloseTo(178.5) // min(basisertrag, jahresgewinn)
      expect(details.steuerVorFreibetrag).toBeCloseTo(32.9556, 3) // 178.5 * 0.26375 * (1 - 0.3)
    })

    test('should handle partial year ownership', () => {
      const details = calculateVorabpauschaleDetailed(10000, 11000, 0.0255, 6, 0.26375, 0.3)

      expect(details.anteilImJahr).toBe(6)
      expect(details.basisertrag).toBeCloseTo(89.25) // 10000 * 0.0255 * 0.7 * (6/12)
      expect(details.vorabpauschaleAmount).toBeCloseTo(89.25)
    })

    test('should limit vorabpauschale to actual gain when basisertrag is higher', () => {
      const details = calculateVorabpauschaleDetailed(10000, 10100, 0.0255, 12, 0.26375, 0.3)

      expect(details.jahresgewinn).toBe(100)
      expect(details.basisertrag).toBeCloseTo(178.5)
      expect(details.vorabpauschaleAmount).toBe(100) // Limited to actual gain
    })

    test('should be zero when there is no gain', () => {
      const details = calculateVorabpauschaleDetailed(10000, 9900, 0.0255, 12, 0.26375, 0.3)

      expect(details.jahresgewinn).toBe(-100)
      expect(details.vorabpauschaleAmount).toBe(0) // Never negative
      expect(details.steuerVorFreibetrag).toBe(0)
    })
  })

  describe('calculateProgressiveTax', () => {
    test('should return zero tax for income below Grundfreibetrag', () => {
      const result = calculateProgressiveTax(10000)
      expect(result.totalTax).toBe(0)
      expect(result.effectiveRate).toBe(0)
      expect(result.marginalRate).toBe(0)
      expect(result.usedGrundfreibetrag).toBe(0)
    })

    test('should return zero tax for income equal to Grundfreibetrag', () => {
      const result = calculateProgressiveTax(12348)
      expect(result.totalTax).toBe(0)
      expect(result.effectiveRate).toBe(0)
      expect(result.marginalRate).toBe(0)
      expect(result.usedGrundfreibetrag).toBe(0)
    })

    test('should calculate tax for income in Zone 2 (12,349€ - 17,799€)', () => {
      // Test with 15,000€ income, tariff 2026
      const result = calculateProgressiveTax(15000)
      // y = (15000 - 12348) / 10000 = 0.2652
      // Tax = (914.51 * 0.2652 + 1400) * 0.2652 = 435.9 -> 435€ (rounded down)
      expect(result.totalTax).toBe(435)
      expect(result.marginalRate).toBe(0.14)
      expect(result.usedGrundfreibetrag).toBe(0)
      expect(result.effectiveRate).toBeCloseTo(435 / 15000, 6)
    })

    test('should calculate tax for income in Zone 3 (17,800€ - 69,878€)', () => {
      // Test with 30,000€ income, tariff 2026
      const result = calculateProgressiveTax(30000)
      // z = (30000 - 17799) / 10000 = 1.2201
      // Tax = (173.10 * 1.2201 + 2397) * 1.2201 + 1034.87 = 4217.9 -> 4217€ (rounded down)
      expect(result.totalTax).toBe(4217)
      expect(result.marginalRate).toBe(0.2397)
      expect(result.usedGrundfreibetrag).toBe(0)
      expect(result.effectiveRate).toBeCloseTo(4217 / 30000, 6)
    })

    test('should calculate tax for income in Zone 4 (69,879€ - 277,825€)', () => {
      // Test with 100,000€ income, tariff 2026
      const result = calculateProgressiveTax(100000)
      // Tax = 0.42 * 100000 - 11,135.63 = 30,864.37 -> 30,864€ (rounded down)
      expect(result.totalTax).toBe(30864)
      expect(result.marginalRate).toBe(0.42)
      expect(result.usedGrundfreibetrag).toBe(0)
      expect(result.effectiveRate).toBeCloseTo(30864 / 100000, 6)
    })

    test('should calculate tax for income in Zone 5 (277,826€+)', () => {
      // Test with 300,000€ income (Reichensteuer applies)
      const result = calculateProgressiveTax(300000)
      // Zone 5 has a 45% marginal rate
      // Tax = 0.45 * 300000 - 19,470.38 = 115,529.62 -> 115,529€ (rounded down)
      expect(result.totalTax).toBe(115529)
      expect(result.marginalRate).toBe(0.45)
      expect(result.usedGrundfreibetrag).toBe(0)
      expect(result.effectiveRate).toBeGreaterThan(0.38) // More than 38%
      expect(result.effectiveRate).toBeLessThan(0.39) // Less than 39%
    })

    test('should handle Grundfreibetrag offset for capital gains', () => {
      // 20,000€ capital gains with 11,604€ Grundfreibetrag to offset
      const result = calculateProgressiveTax(20000, 11604, 0)
      // After offset: 20,000 - 11,604 = 8,396€ taxable
      // This falls in Zone 1, so no tax
      expect(result.usedGrundfreibetrag).toBe(11604)
      expect(result.totalTax).toBe(0)
    })

    test('should handle partially used Grundfreibetrag', () => {
      // 20,000€ income with 5,000€ Grundfreibetrag already used
      const result = calculateProgressiveTax(20000, 11604, 5000)
      const remainingGrundfreibetrag = 11604 - 5000 // 6,604€
      expect(result.usedGrundfreibetrag).toBe(remainingGrundfreibetrag)
      // Taxable income: 20,000 - 6,604 = 13,396€
      // This falls in Zone 2 of the 2026 tariff: y = 0.1048, tax = 156.6 -> 156€
      expect(result.totalTax).toBe(156)
    })

    test('should handle fully used Grundfreibetrag', () => {
      const result = calculateProgressiveTax(20000, 11604, 11604)
      expect(result.usedGrundfreibetrag).toBe(0)
      // Full 20,000€ is taxable, falls in Zone 3 of the 2026 tariff: 1,570€
      expect(result.totalTax).toBe(1570)
    })

    test('should provide detailed bracket breakdown', () => {
      const result = calculateProgressiveTax(30000)
      expect(result.bracketBreakdown.length).toBeGreaterThan(0)
      // Should show which bracket the income falls into
      const lastBracket = result.bracketBreakdown[result.bracketBreakdown.length - 1]
      expect(lastBracket.bracket.marginalRate).toBe(0.2397) // Zone 3
    })
  })

  describe('tariff of the tax year', () => {
    test('calculateProgressiveTaxOnVorabpauschale gives different tax for 2024 and 2026', () => {
      // 30,000 EUR Vorabpauschale, no Teilfreistellung: taxable income 30,000 EUR
      const result2024 = calculateProgressiveTaxOnVorabpauschale(30000, 0, 0, 0, false, 9, 2024)
      const result2026 = calculateProgressiveTaxOnVorabpauschale(30000, 0, 0, 0, false, 9, 2026)

      expect(result2024.totalTax).toBe(calculateIncomeTax(30000, 2024))
      expect(result2026.totalTax).toBe(calculateIncomeTax(30000, 2026))
      expect(result2024.totalTax).toBeGreaterThan(result2026.totalTax)
    })

    test('performGuenstigerPruefung passes the year to the progressive tariff', () => {
      const pruefung2024 = performGuenstigerPruefung(30000, 0.26375, undefined, 0, {
        useProgressiveTax: true,
        year: 2024,
      })
      const pruefung2026 = performGuenstigerPruefung(30000, 0.26375, undefined, 0, {
        useProgressiveTax: true,
        year: 2026,
      })

      expect(pruefung2024.personalTaxAmount).toBe(calculateIncomeTax(30000, 2024))
      expect(pruefung2026.personalTaxAmount).toBe(calculateIncomeTax(30000, 2026))
      expect(pruefung2024.personalTaxAmount).toBeGreaterThan(pruefung2026.personalTaxAmount)
    })

    test('uses the same floored income for the zone and the tax', () => {
      // 17,799.9 EUR is floored to 17,799 EUR, the upper limit of zone 2 in 2026
      const result = calculateProgressiveTax(17799.9, 0, 0, 2026)
      expect(result.totalTax).toBe(calculateIncomeTax(17799, 2026))
      expect(result.marginalRate).toBe(0.14)
      expect(result.bracketBreakdown[0].taxableAmount).toBe(17799 - 12348)
    })
  })

  describe('calculateProgressiveTaxOnVorabpauschale', () => {
    test('should apply Teilfreistellung before progressive tax calculation', () => {
      // 20,000€ Vorabpauschale with 30% Teilfreistellung
      // Taxable: 20,000 * (1 - 0.3) = 14,000€
      const result = calculateProgressiveTaxOnVorabpauschale(20000, 0.3)

      // 14,000€ falls in Zone 2 of the 2026 tariff: y = 0.1652, tax = 256.4 -> 256€
      expect(result.totalTax).toBe(256)
      expect(result.kirchensteuer).toBe(0)
    })

    test('should calculate Kirchensteuer when active', () => {
      const resultWithoutKirchensteuer = calculateProgressiveTaxOnVorabpauschale(20000, 0.3, 0, 0, false, 9)
      const resultWithKirchensteuer = calculateProgressiveTaxOnVorabpauschale(20000, 0.3, 0, 0, true, 9)

      // Kirchensteuer should be 9% of the base tax
      expect(resultWithKirchensteuer.kirchensteuer).toBeCloseTo(
        resultWithoutKirchensteuer.totalTax * 0.09,
        2,
      )
      expect(resultWithKirchensteuer.totalTax).toBeCloseTo(
        resultWithoutKirchensteuer.totalTax * 1.09,
        2,
      )
    })

    test('should handle different Kirchensteuersatz (8% vs 9%)', () => {
      const resultWith9Percent = calculateProgressiveTaxOnVorabpauschale(20000, 0.3, 0, 0, true, 9)
      const resultWith8Percent = calculateProgressiveTaxOnVorabpauschale(20000, 0.3, 0, 0, true, 8)

      // 8% should result in slightly less Kirchensteuer than 9%
      expect(resultWith8Percent.kirchensteuer).toBeLessThan(resultWith9Percent.kirchensteuer)
      expect(resultWith8Percent.totalTax).toBeLessThan(resultWith9Percent.totalTax)
    })

    test('should handle high Vorabpauschale with progressive rates', () => {
      // 100,000€ Vorabpauschale with 30% Teilfreistellung
      // Taxable: 100,000 * 0.7 = 70,000€
      const result = calculateProgressiveTaxOnVorabpauschale(100000, 0.3, 0, 0, false, 9)

      // Should reach Zone 4 (42% marginal rate)
      expect(result.marginalRate).toBe(0.42)
      expect(result.totalTax).toBeGreaterThan(15000)
      expect(result.totalTax).toBeLessThan(19000)
    })

    test('should handle zero Teilfreistellung', () => {
      // 20,000€ Vorabpauschale with no Teilfreistellung
      const result = calculateProgressiveTaxOnVorabpauschale(20000, 0, 0, 0, false, 9)

      // Full 20,000€ is taxable, falls in Zone 3 of the 2026 tariff: 1,570€
      expect(result.totalTax).toBe(1570)
    })

    test('should return zero tax for Vorabpauschale below Grundfreibetrag with offset', () => {
      // 10,000€ Vorabpauschale with 30% Teilfreistellung
      // Taxable: 10,000 * 0.7 = 7,000€
      // With 11,604€ Grundfreibetrag offset, this results in 0 tax
      const result = calculateProgressiveTaxOnVorabpauschale(10000, 0.3, 11604, 0, false, 9)

      expect(result.totalTax).toBe(0)
      expect(result.effectiveRate).toBe(0)
      expect(result.kirchensteuer).toBe(0)
      expect(result.usedGrundfreibetrag).toBe(7000)
    })
  })
})

describe('Grundfreibetrag mode helpers', () => {
  test('getGrundfreibetragForPlanningMode uses the official value of the requested year', () => {
    expect(getGrundfreibetragForPlanningMode('individual', 2026)).toBe(12348)
    expect(getGrundfreibetragForPlanningMode('couple', 2026)).toBe(2 * 12348)
  })

  test.each([
    [11604, false],
    [23208, false],
    [undefined, false],
    [null, false],
    ['23208', false],
    [15000, true],
    [0, true],
  ])('inferGrundfreibetragManuell(%s) is %s', (stored, expected) => {
    expect(inferGrundfreibetragManuell(stored)).toBe(expected)
  })

  test('resolveGrundfreibetragManuell keeps an explicit boolean and infers otherwise', () => {
    expect(resolveGrundfreibetragManuell(true, 23208)).toBe(true)
    expect(resolveGrundfreibetragManuell(false, 15000)).toBe(false)
    expect(resolveGrundfreibetragManuell('true', 15000)).toBe(true)
    expect(resolveGrundfreibetragManuell(undefined, 23208)).toBe(false)
  })

  test('isStandardGrundfreibetragValue accepts legacy defaults and the recommended values only', () => {
    expect(isStandardGrundfreibetragValue(11604)).toBe(true)
    expect(isStandardGrundfreibetragValue(23208)).toBe(true)
    expect(isStandardGrundfreibetragValue(getGrundfreibetragForPlanningMode('individual'))).toBe(true)
    expect(isStandardGrundfreibetragValue(getGrundfreibetragForPlanningMode('couple'))).toBe(true)
    // 2025 value: a deliberate input, not a placeholder
    expect(isStandardGrundfreibetragValue(12096)).toBe(false)
    expect(isStandardGrundfreibetragValue(15000)).toBe(false)
  })
})
