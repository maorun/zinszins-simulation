import { describe, it, expect } from 'vitest'
import {
  calculateYearlyKirchensteuer,
  compareKirchensteuerImpact,
  simulateSperrvermerk,
  calculateEffectiveTaxRate,
  validateKirchensteuerConfig,
  type KirchensteuerConfig,
} from './kirchensteuer-optimization'

describe('kirchensteuer-optimization', () => {
  const defaultConfig: KirchensteuerConfig = {
    kirchensteuerAktiv: true,
    kirchensteuersatz: 9,
    kapitalertragsteuer: 26.375,
    teilfreistellungsquote: 30,
    sparerPauschbetrag: 1000,
  }

  describe('calculateYearlyKirchensteuer', () => {
    it('should calculate church tax correctly for a single year', () => {
      const result = calculateYearlyKirchensteuer(2024, 10000, defaultConfig)

      expect(result.jahr).toBe(2024)
      expect(result.kapitalertrag).toBe(10000)
      expect(result.teilfreigestellterErtrag).toBe(7000) // 10000 * (1 - 0.3)
      expect(result.steuerpflichtigerErtrag).toBe(6000) // 7000 - 1000 Sparer-Pauschbetrag

      // Abgeltungsteuer + Soli: 6000 * (0.244499 + 0.013447) = 1547.68
      expect(result.kapitalertragsteuerBetrag).toBeCloseTo(1547.68, 2)

      // Kirchensteuer: 6000 * 0.022005 = 132.03
      expect(result.kirchensteuerBetrag).toBeCloseTo(132.03, 2)

      // Total tax: 6000 * 0.279951 = 1679.71
      expect(result.gesamtsteuer).toBeCloseTo(1679.71, 2)

      // Net gains: 10000 - 1679.71 = 8320.29
      expect(result.nettoertrag).toBeCloseTo(8320.29, 2)
    })

    it('should apply the reduced Abgeltungsteuer rate (§ 32d Abs. 1 EStG) after the Sparer-Pauschbetrag', () => {
      const config: KirchensteuerConfig = {
        ...defaultConfig,
        teilfreistellungsquote: 0,
        sparerPauschbetrag: 1000,
      }

      // 11,000 € gain - 1,000 € Sparer-Pauschbetrag = 10,000 € taxable gain
      const result = calculateYearlyKirchensteuer(2024, 11000, config)

      expect(result.steuerpflichtigerErtrag).toBe(10000)
      // Combined rate 27.995 % at 9 % church tax
      expect(result.gesamtsteuer).toBeCloseTo(2799.51, 2)
      expect(result.kirchensteuerBetrag).toBeCloseTo(220.05, 2)
      expect(result.kapitalertragsteuerBetrag).toBeCloseTo(2579.46, 2)
    })

    it('should not deduct a Sparer-Pauschbetrag when it is 0', () => {
      const config: KirchensteuerConfig = { ...defaultConfig, teilfreistellungsquote: 0, sparerPauschbetrag: 0 }

      const result = calculateYearlyKirchensteuer(2024, 10000, config)

      expect(result.steuerpflichtigerErtrag).toBe(10000)
      expect(result.gesamtsteuer).toBeCloseTo(2799.51, 2)
    })

    it('should ignore a negative Sparer-Pauschbetrag', () => {
      const config: KirchensteuerConfig = { ...defaultConfig, teilfreistellungsquote: 0, sparerPauschbetrag: -500 }

      expect(calculateYearlyKirchensteuer(2024, 10000, config).steuerpflichtigerErtrag).toBe(10000)
    })

    it('should use the default 1,000 € Sparer-Pauschbetrag when the field is missing or NaN', () => {
      const base = { kirchensteuerAktiv: true, kirchensteuersatz: 9, kapitalertragsteuer: 26.375, teilfreistellungsquote: 0 }

      expect(calculateYearlyKirchensteuer(2024, 11000, base).steuerpflichtigerErtrag).toBe(10000)
      expect(
        calculateYearlyKirchensteuer(2024, 11000, { ...base, sparerPauschbetrag: Number.NaN }).steuerpflichtigerErtrag,
      ).toBe(10000)
    })

    it('should return 0 € tax when the gain is below the Sparer-Pauschbetrag', () => {
      const config: KirchensteuerConfig = { ...defaultConfig, teilfreistellungsquote: 0 }

      const result = calculateYearlyKirchensteuer(2024, 800, config)

      expect(result.steuerpflichtigerErtrag).toBe(0)
      expect(result.gesamtsteuer).toBe(0)
      expect(result.kirchensteuerBetrag).toBe(0)
      expect(result.nettoertrag).toBe(800)
    })

    it('should not calculate church tax when kirchensteuerAktiv is false', () => {
      const config: KirchensteuerConfig = {
        ...defaultConfig,
        kirchensteuerAktiv: false,
      }

      const result = calculateYearlyKirchensteuer(2024, 10000, config)

      expect(result.kirchensteuerBetrag).toBe(0)
      expect(result.gesamtsteuer).toBeCloseTo(1582.5, 2) // 6000 * 0.26375
      expect(result.nettoertrag).toBeCloseTo(8417.5, 2) // 10000 - 1582.5
    })

    it('should handle 8% church tax rate (Bavaria, Baden-Württemberg)', () => {
      const config: KirchensteuerConfig = {
        ...defaultConfig,
        kirchensteuersatz: 8,
      }

      const result = calculateYearlyKirchensteuer(2024, 10000, config)

      // Kirchensteuer: 6000 * (0.25 / 1.02) * 0.08 = 117.65
      expect(result.kirchensteuerBetrag).toBeCloseTo(117.65, 2)

      // Total tax: 6000 * 0.278186 = 1669.12
      expect(result.gesamtsteuer).toBeCloseTo(1669.12, 2)
    })

    it('should handle zero capital gains', () => {
      const result = calculateYearlyKirchensteuer(2024, 0, defaultConfig)

      expect(result.kapitalertrag).toBe(0)
      expect(result.gesamtsteuer).toBe(0)
      expect(result.nettoertrag).toBe(0)
    })

    it('should handle no partial exemption (0% Teilfreistellung)', () => {
      const config: KirchensteuerConfig = {
        ...defaultConfig,
        teilfreistellungsquote: 0,
      }

      const result = calculateYearlyKirchensteuer(2024, 10000, config)

      expect(result.teilfreigestellterErtrag).toBe(10000) // No exemption
      expect(result.steuerpflichtigerErtrag).toBe(9000) // 10000 - 1000 Sparer-Pauschbetrag

      // Kirchensteuer: 9000 * 0.022005 = 198.04
      expect(result.kirchensteuerBetrag).toBeCloseTo(198.04, 2)
    })
  })

  describe('compareKirchensteuerImpact', () => {
    it('should compare impact over multiple years', () => {
      const yearlyGains = [
        { jahr: 2024, kapitalertrag: 10000 },
        { jahr: 2025, kapitalertrag: 12000 },
        { jahr: 2026, kapitalertrag: 15000 },
      ]

      const comparison = compareKirchensteuerImpact(yearlyGains, defaultConfig)

      // Verify with church tax
      expect(comparison.mitKirchensteuer.yearlyResults).toHaveLength(3)
      expect(comparison.mitKirchensteuer.gesamtsteuer).toBeGreaterThan(0)

      // Verify without church tax
      expect(comparison.ohneKirchensteuer.yearlyResults).toHaveLength(3)
      expect(comparison.ohneKirchensteuer.gesamtsteuer).toBeGreaterThan(0)

      // Verify additional burden
      expect(comparison.mehrbelastung).toBeGreaterThan(0)
      expect(comparison.mehrbelastung).toBe(
        comparison.mitKirchensteuer.gesamtsteuer - comparison.ohneKirchensteuer.gesamtsteuer,
      )

      // Verify percentage calculation
      const totalGains = 37000 // 10000 + 12000 + 15000
      expect(comparison.mehrbelastungProzent).toBeCloseTo((comparison.mehrbelastung / totalGains) * 100, 2)
    })

    it('should show higher net earnings without church tax', () => {
      const yearlyGains = [{ jahr: 2024, kapitalertrag: 10000 }]

      const comparison = compareKirchensteuerImpact(yearlyGains, defaultConfig)

      expect(comparison.ohneKirchensteuer.nettoertrag).toBeGreaterThan(comparison.mitKirchensteuer.nettoertrag)
    })

    it('should handle empty yearly gains array', () => {
      const comparison = compareKirchensteuerImpact([], defaultConfig)

      expect(comparison.mitKirchensteuer.gesamtsteuer).toBe(0)
      expect(comparison.ohneKirchensteuer.gesamtsteuer).toBe(0)
      expect(comparison.mehrbelastung).toBe(0)
      expect(comparison.mehrbelastungProzent).toBe(0)
    })

    it('should calculate percentage burden correctly for realistic scenario', () => {
      // Realistic 20-year investment scenario
      const yearlyGains = Array.from({ length: 20 }, (_, i) => ({
        jahr: 2024 + i,
        kapitalertrag: 5000 + i * 100, // Growing gains
      }))

      const comparison = compareKirchensteuerImpact(yearlyGains, defaultConfig)

      // Additional burden is below 1 % of total gains (reduced rate, Sparer-Pauschbetrag)
      const totalGains = yearlyGains.reduce((sum, { kapitalertrag }) => sum + kapitalertrag, 0)
      // Per year: taxable gain * (combined rate 27.995 % - 26.375 % without church tax)
      const expectedBurden = yearlyGains.reduce(
        (sum, { kapitalertrag }) => sum + (kapitalertrag * 0.7 - 1000) * (0.2799511002444988 - 0.26375),
        0,
      )
      expect(comparison.mehrbelastung).toBeCloseTo(expectedBurden, 2)
      expect(comparison.mehrbelastungProzent).toBeCloseTo((expectedBurden / totalGains) * 100, 2)
    })
  })

  describe('simulateSperrvermerk', () => {
    it('should simulate Sperrvermerk correctly', () => {
      const simulation = simulateSperrvermerk(10000, defaultConfig)

      // Tax liability is the same with or without Sperrvermerk
      expect(simulation.automatischeAbfuehrung.gesamtsteuer).toBe(simulation.mitSperrvermerk.gesamtsteuer)
      expect(simulation.automatischeAbfuehrung.nettoertrag).toBe(simulation.mitSperrvermerk.nettoertrag)

      // Manual payment equals church tax amount
      expect(simulation.mitSperrvermerk.manuelleZahlung).toBeGreaterThan(0)

      // Hint should be provided
      expect(simulation.hinweis).toContain('Sperrvermerk')
      expect(simulation.hinweis).toContain('automatische')
    })

    it('should show no manual payment when church tax is disabled', () => {
      const config: KirchensteuerConfig = {
        ...defaultConfig,
        kirchensteuerAktiv: false,
      }

      const simulation = simulateSperrvermerk(10000, config)

      expect(simulation.mitSperrvermerk.manuelleZahlung).toBe(0)
    })

    it('should calculate manual payment equal to church tax', () => {
      const simulation = simulateSperrvermerk(10000, defaultConfig)
      const result = calculateYearlyKirchensteuer(new Date().getFullYear(), 10000, defaultConfig)

      expect(simulation.mitSperrvermerk.manuelleZahlung).toBeCloseTo(result.kirchensteuerBetrag, 2)
    })
  })

  describe('calculateEffectiveTaxRate', () => {
    it('should calculate effective tax rate with church tax', () => {
      const effectiveRate = calculateEffectiveTaxRate(defaultConfig)

      // § 32d Abs. 1 EStG: 24.45% + Soli 1.34% + Kirchensteuer 2.20% = 27.995%
      expect(effectiveRate).toBeCloseTo(27.995, 3)
    })

    it('should calculate effective tax rate without church tax', () => {
      const config: KirchensteuerConfig = {
        ...defaultConfig,
        kirchensteuerAktiv: false,
      }

      const effectiveRate = calculateEffectiveTaxRate(config)

      // Base: 25% + Soli: 1.375% = 26.375%
      expect(effectiveRate).toBeCloseTo(26.375, 2)
    })

    it('should handle 8% church tax rate', () => {
      const config: KirchensteuerConfig = {
        ...defaultConfig,
        kirchensteuersatz: 8,
      }

      const effectiveRate = calculateEffectiveTaxRate(config)

      // § 32d Abs. 1 EStG: 24.51% + Soli 1.35% + Kirchensteuer 1.96% = 27.819%
      expect(effectiveRate).toBeCloseTo(27.819, 3)
    })
  })

  describe('validateKirchensteuerConfig', () => {
    it('should validate correct configuration', () => {
      const validation = validateKirchensteuerConfig(defaultConfig)

      expect(validation.valid).toBe(true)
      expect(validation.errors).toHaveLength(0)
    })

    it('should reject a negative or non-finite Sparer-Pauschbetrag', () => {
      for (const sparerPauschbetrag of [-1, Number.NaN, Number.POSITIVE_INFINITY]) {
        const validation = validateKirchensteuerConfig({ ...defaultConfig, sparerPauschbetrag })

        expect(validation.valid).toBe(false)
        expect(validation.errors[0]).toContain('Sparer-Pauschbetrag')
      }
    })

    it('should reject a church tax rate between 8 and 9', () => {
      const validation = validateKirchensteuerConfig({ ...defaultConfig, kirchensteuersatz: 8.5 })

      expect(validation.valid).toBe(false)
      expect(validation.errors[0]).toContain('Kirchensteuersatz')
    })

    it('should reject invalid church tax rate', () => {
      const config: KirchensteuerConfig = {
        ...defaultConfig,
        kirchensteuersatz: 10, // Invalid: must be 8 or 9
      }

      const validation = validateKirchensteuerConfig(config)

      expect(validation.valid).toBe(false)
      expect(validation.errors).toHaveLength(1)
      expect(validation.errors[0]).toContain('Kirchensteuersatz')
    })

    it('should reject invalid capital gains tax rate', () => {
      const config: KirchensteuerConfig = {
        ...defaultConfig,
        kapitalertragsteuer: 35, // Too high
      }

      const validation = validateKirchensteuerConfig(config)

      expect(validation.valid).toBe(false)
      expect(validation.errors[0]).toContain('Kapitalertragsteuer')
    })

    it('should reject invalid partial exemption rate', () => {
      const config: KirchensteuerConfig = {
        ...defaultConfig,
        teilfreistellungsquote: 150, // Out of range
      }

      const validation = validateKirchensteuerConfig(config)

      expect(validation.valid).toBe(false)
      expect(validation.errors[0]).toContain('Teilfreistellungsquote')
    })

    it('should accumulate multiple errors', () => {
      const config: KirchensteuerConfig = {
        kirchensteuerAktiv: true,
        kirchensteuersatz: 15, // Invalid
        kapitalertragsteuer: 50, // Invalid
        teilfreistellungsquote: 200, // Invalid
      }

      const validation = validateKirchensteuerConfig(config)

      expect(validation.valid).toBe(false)
      expect(validation.errors).toHaveLength(3)
    })

    it('should validate Bavaria/Baden-Württemberg rate (8%)', () => {
      const config: KirchensteuerConfig = {
        ...defaultConfig,
        kirchensteuersatz: 8,
      }

      const validation = validateKirchensteuerConfig(config)

      expect(validation.valid).toBe(true)
    })

    it('should validate other states rate (9%)', () => {
      const config: KirchensteuerConfig = {
        ...defaultConfig,
        kirchensteuersatz: 9,
      }

      const validation = validateKirchensteuerConfig(config)

      expect(validation.valid).toBe(true)
    })
  })

  describe('integration tests', () => {
    it('should calculate realistic long-term impact', () => {
      // 30-year investment with growing capital gains
      const yearlyGains = Array.from({ length: 30 }, (_, i) => ({
        jahr: 2024 + i,
        kapitalertrag: 3000 + i * 200, // Growing from 3k to 8.8k
      }))

      const comparison = compareKirchensteuerImpact(yearlyGains, defaultConfig)

      // Total gains should be significant
      const totalGains = yearlyGains.reduce((sum, { kapitalertrag }) => sum + kapitalertrag, 0)
      expect(totalGains).toBeGreaterThan(150000)

      // Additional burden is roughly 0.9-1.1% of total gains
      expect(comparison.mehrbelastung).toBeGreaterThan(1000)
      expect(comparison.mehrbelastungProzent).toBeGreaterThan(0.5)
      expect(comparison.mehrbelastungProzent).toBeLessThan(1.5)

      // Net earnings difference should equal the additional burden
      const netDifference =
        comparison.ohneKirchensteuer.nettoertrag - comparison.mitKirchensteuer.nettoertrag

      expect(netDifference).toBeCloseTo(comparison.mehrbelastung, 2)
    })

    it('should handle scenario with no partial exemption', () => {
      const config: KirchensteuerConfig = {
        ...defaultConfig,
        teilfreistellungsquote: 0, // No exemption (e.g., bonds)
      }

      const yearlyGains = [{ jahr: 2024, kapitalertrag: 10000 }]
      const comparison = compareKirchensteuerImpact(yearlyGains, config)

      // Church tax burden should be higher without partial exemption
      expect(comparison.mehrbelastungProzent).toBeGreaterThan(1)
    })

    it('should validate effective tax rate matches actual calculations', () => {
      const effectiveRate = calculateEffectiveTaxRate(defaultConfig)
      const result = calculateYearlyKirchensteuer(2024, 10000, {
        ...defaultConfig,
        teilfreistellungsquote: 0, // To simplify calculation
        sparerPauschbetrag: 0, // To simplify calculation
      })

      const actualRate = (result.gesamtsteuer / result.kapitalertrag) * 100

      expect(actualRate).toBeCloseTo(effectiveRate, 1)
    })
  })
})
