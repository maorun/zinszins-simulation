import { simulate } from '@domain/simulate'
import { SimulationAnnual } from '@domain/types/simulation'
import type { SparplanElement } from '@domain/types/sparplan'
import type { ReturnConfiguration } from '@domain/types/returns'

describe('Simulate (Compound Interest) Calculations', () => {
  // Helper function to create test SparplanElement
  const createSparplanElement = (
    start: string,
    einzahlung: number,
    type: 'sparplan' | 'einmalzahlung' = 'sparplan',
    gewinn?: number,
  ): SparplanElement => {
    if (type === 'einmalzahlung') {
      return {
        start: new Date(start),
        type: 'einmalzahlung',
        einzahlung,
        gewinn: gewinn || 0,
        simulation: {},
      }
    }
    return {
      start: new Date(start),
      type: 'sparplan',
      einzahlung,
      simulation: {},
    }
  }


  describe('Inflation application modes for savings phase', () => {
    test('should apply sparplan mode correctly (default behavior)', () => {
      const elements = [createSparplanElement('2023-01-01', 10000), createSparplanElement('2024-01-01', 10000)]

      const result = simulate({
        startYear: 2023,
        endYear: 2024,
        elements,
        returnConfig: { mode: 'fixed', fixedRate: 0.05 },
        steuerlast: 0.0,
        simulationAnnual: 'yearly',
        inflationAktivSparphase: true,
        inflationsrateSparphase: 2, // 2% inflation
        inflationAnwendungSparphase: 'sparplan', // Explicitly set sparplan mode
      })

      // Base year should be unchanged
      expect(result[0].simulation[2023].startkapital).toBe(10000)

      // Year 2024 (1 year later): 10000 * 1.02 = 10200
      expect(result[1].simulation[2024].startkapital).toBeCloseTo(10000 * 1.02, 2)
    })

    test('should apply gesamtmenge mode correctly', () => {
      const elements = [createSparplanElement('2023-01-01', 10000), createSparplanElement('2024-01-01', 10000)]

      const result = simulate({
        startYear: 2023,
        endYear: 2024,
        elements,
        returnConfig: { mode: 'fixed', fixedRate: 0.05 },
        steuerlast: 0.0,
        simulationAnnual: 'yearly',
        inflationAktivSparphase: true,
        inflationsrateSparphase: 2, // 2% inflation
        inflationAnwendungSparphase: 'gesamtmenge', // Apply inflation to total amount
      })

      // In gesamtmenge mode, contributions are not inflated
      expect(result[0].simulation[2023].startkapital).toBe(10000)
      expect(result[1].simulation[2024].startkapital).toBe(10000) // Not inflated

      // The endkapital should be reduced by inflation annually (2%)
      // Year 2023: 10000 * 1.05 * 0.98 = 10290
      expect(result[0].simulation[2023].endkapital).toBeCloseTo(10290, 2)
      // Year 2024: 10000 * 1.05 * 0.98 = 10290 (same reduction)
      expect(result[1].simulation[2024].endkapital).toBeCloseTo(10290, 2)
    })

    test('should default to sparplan mode when not specified', () => {
      const elements = [createSparplanElement('2023-01-01', 10000), createSparplanElement('2024-01-01', 10000)]

      // Test without inflationAnwendungSparphase specified
      const resultDefault = simulate({
        startYear: 2023,
        endYear: 2024,
        elements,
        returnConfig: { mode: 'fixed', fixedRate: 0.05 },
        steuerlast: 0.0,
        simulationAnnual: 'yearly',
        inflationAktivSparphase: true,
        inflationsrateSparphase: 2,
        // inflationAnwendungSparphase not specified - should default to sparplan
      })

      // Test with explicit sparplan mode
      const resultExplicit = simulate({
        startYear: 2023,
        endYear: 2024,
        elements,
        returnConfig: { mode: 'fixed', fixedRate: 0.05 },
        steuerlast: 0.0,
        simulationAnnual: 'yearly',
        inflationAktivSparphase: true,
        inflationsrateSparphase: 2,
        inflationAnwendungSparphase: 'sparplan',
      })

      // Both should behave the same (sparplan mode)
      expect(resultDefault[0].simulation[2023].startkapital).toBe(resultExplicit[0].simulation[2023].startkapital)
      expect(resultDefault[1].simulation[2024].startkapital).toBe(resultExplicit[1].simulation[2024].startkapital)
    })

    test('should work with gesamtmenge mode and taxes', () => {
      const elements = [createSparplanElement('2023-01-01', 10000)]

      const result = simulate({
        startYear: 2023,
        endYear: 2023,
        elements,
        returnConfig: { mode: 'fixed', fixedRate: 0.05 },
        steuerlast: 0.26375, // German capital gains tax
        simulationAnnual: 'yearly',
        inflationAktivSparphase: true,
        inflationsrateSparphase: 2,
        inflationAnwendungSparphase: 'gesamtmenge',
        freibetragPerYear: { 2023: 2000 }, // Tax allowance
      })

      // Should still apply inflation reduction after taxes
      expect(result[0].simulation[2023]).toBeDefined()
      // With inflation reduction: actual endkapital should be less than nominal
      expect(result[0].simulation[2023].endkapital).toBeGreaterThan(0)
      // The endkapital should be reduced by inflation (2%)
      expect(result[0].simulation[2023].endkapital).toBeLessThan(10500) // Should be less than nominal 5% growth
    })

    test('should not produce negative returns over long periods', () => {
      // This test addresses the reported issue where long simulation periods
      // with gesamtmenge inflation mode produced negative returns
      const elements = [createSparplanElement('2025-01-01', 10000)]

      const result = simulate({
        startYear: 2025,
        endYear: 2065, // 40 year span like the reported issue
        elements,
        returnConfig: { mode: 'fixed', fixedRate: 0.07 }, // 7% return
        steuerlast: 0.0, // No tax to isolate inflation effects
        simulationAnnual: 'yearly',
        inflationAktivSparphase: true,
        inflationsrateSparphase: 2, // 2% inflation
        inflationAnwendungSparphase: 'gesamtmenge',
      })

      const finalYear = 2065
      const simulation = result[0].simulation[finalYear]

      expect(simulation).toBeDefined()

      // With 7% growth and 2% inflation reduction each year:
      // Each year: capital * 1.07 * 0.98 = capital * 1.0486
      // Over 40 years: 10000 * (1.0486^40) ≈ 58,374
      expect(simulation.endkapital).toBeGreaterThan(40000) // Should be around 58,374
      expect(simulation.endkapital).toBeLessThan(80000) // Should be much less than nominal
      expect(simulation.zinsen).toBeGreaterThan(0) // Interest should be positive
    })

    test('should not apply gesamtmenge mode when inflation is disabled', () => {
      const elements = [createSparplanElement('2023-01-01', 10000)]

      const result = simulate({
        startYear: 2023,
        endYear: 2023,
        elements,
        returnConfig: { mode: 'fixed', fixedRate: 0.05 },
        steuerlast: 0.0,
        simulationAnnual: 'yearly',
        inflationAktivSparphase: false, // Inflation disabled
        inflationsrateSparphase: 2,
        inflationAnwendungSparphase: 'gesamtmenge',
      })

      // Should behave like normal calculation without inflation
      expect(result[0].simulation[2023].endkapital).toBeCloseTo(10500, 2) // 10000 * 1.05
    })
  })

  describe('SimulationAnnual constants', () => {
    test('should have correct values', () => {
      expect(SimulationAnnual.yearly).toBe('yearly')
      expect(SimulationAnnual.monthly).toBe('monthly')
    })
  })

  describe('Günstigerprüfung with church tax in the savings phase', () => {
    const runWithChurchTax = (kirchensteuerAktiv: boolean | undefined, kirchensteuersatz?: number) => {
      const result = simulate({
        startYear: 2023,
        endYear: 2024,
        elements: [createSparplanElement('2023-01-01', 2000000, 'einmalzahlung')],
        returnConfig: { mode: 'fixed', fixedRate: 0.07 },
        steuerlast: 0.26375,
        simulationAnnual: 'yearly',
        teilfreistellungsquote: 0.3,
        freibetragPerYear: { 2023: 0, 2024: 0 },
        guenstigerPruefungAktiv: true,
        kirchensteuerAktiv,
        kirchensteuersatz,
      })
      return result[0].simulation[2024].bezahlteSteuer
    }

    test('should charge a higher tax with church tax 9 % than without church tax', () => {
      const taxWithoutChurchTax = runWithChurchTax(false, 9)
      const taxWithChurchTax = runWithChurchTax(true, 9)

      expect(taxWithoutChurchTax).toBeGreaterThan(0)
      expect(taxWithChurchTax).toBeGreaterThan(taxWithoutChurchTax)
    })

    test('should scale the tax with the church tax rate', () => {
      const taxWithoutChurchTax = runWithChurchTax(false, 9)
      const taxAt8Percent = runWithChurchTax(true, 8)
      const taxAt9Percent = runWithChurchTax(true, 9)

      expect(taxAt8Percent).toBeGreaterThan(taxWithoutChurchTax)
      expect(taxAt9Percent).toBeGreaterThan(taxAt8Percent)
    })

    test('should match the run without church tax when the option is not set', () => {
      expect(runWithChurchTax(undefined)).toBe(runWithChurchTax(false, 9))
    })
  })

  describe('New API with ReturnConfiguration', () => {
    test('should work with fixed return configuration', () => {
      const elements = [createSparplanElement('2023-01-01', 24000)]
      const returnConfig: ReturnConfiguration = {
        mode: 'fixed',
        fixedRate: 0.05,
      }

      const result = simulate({
        startYear: 2023,
        endYear: 2025,
        elements,
        returnConfig,
        steuerlast: 0.26375,
        simulationAnnual: 'yearly',
      })

      expect(result).toHaveLength(1)
      expect(result[0].simulation).toBeDefined()
      expect(Object.keys(result[0].simulation)).toContain('2023')
      expect(Object.keys(result[0].simulation)).toContain('2024')
      expect(Object.keys(result[0].simulation)).toContain('2025')
    })

    test('should work with random return configuration', () => {
      const elements = [createSparplanElement('2023-01-01', 24000)]
      const returnConfig: ReturnConfiguration = {
        mode: 'random',
        randomConfig: {
          averageReturn: 0.07,
          standardDeviation: 0.15,
          seed: 42,
        },
      }

      const result = simulate({
        startYear: 2023,
        endYear: 2025,
        elements,
        returnConfig,
        steuerlast: 0.26375,
        simulationAnnual: 'yearly',
      })

      expect(result).toHaveLength(1)
      expect(result[0].simulation).toBeDefined()
      expect(Object.keys(result[0].simulation)).toContain('2023')
      expect(Object.keys(result[0].simulation)).toContain('2024')
      expect(Object.keys(result[0].simulation)).toContain('2025')

      // Results should be valid
      const simulation2023 = result[0].simulation[2023]
      expect(simulation2023.endkapital).toBeGreaterThan(0)
      expect(simulation2023.startkapital).toBe(24000)
    })

    test('should produce deterministic results with same random seed', () => {
      const elements1 = [createSparplanElement('2023-01-01', 24000)]
      const elements2 = [createSparplanElement('2023-01-01', 24000)]

      const returnConfig: ReturnConfiguration = {
        mode: 'random',
        randomConfig: {
          averageReturn: 0.07,
          seed: 12345,
        },
      }

      const result1 = simulate({
        startYear: 2023,
        endYear: 2025,
        elements: elements1,
        returnConfig,
        steuerlast: 0.26375,
        simulationAnnual: 'yearly',
      })
      const result2 = simulate({
        startYear: 2023,
        endYear: 2025,
        elements: elements2,
        returnConfig,
        steuerlast: 0.26375,
        simulationAnnual: 'yearly',
      })

      // Results should be identical with same seed
      expect(result1[0].simulation[2023].endkapital).toBe(result2[0].simulation[2023].endkapital)
      expect(result1[0].simulation[2024].endkapital).toBe(result2[0].simulation[2024].endkapital)
      expect(result1[0].simulation[2025].endkapital).toBe(result2[0].simulation[2025].endkapital)
    })

    test('should produce different results with different random seeds', () => {
      const elements1 = [createSparplanElement('2023-01-01', 24000)]
      const elements2 = [createSparplanElement('2023-01-01', 24000)]

      const returnConfig1: ReturnConfiguration = {
        mode: 'random',
        randomConfig: { averageReturn: 0.07, seed: 1 },
      }

      const returnConfig2: ReturnConfiguration = {
        mode: 'random',
        randomConfig: { averageReturn: 0.07, seed: 2 },
      }

      const result1 = simulate({
        startYear: 2023,
        endYear: 2025,
        elements: elements1,
        returnConfig: returnConfig1,
        steuerlast: 0.26375,
        simulationAnnual: 'yearly',
      })
      const result2 = simulate({
        startYear: 2023,
        endYear: 2025,
        elements: elements2,
        returnConfig: returnConfig2,
        steuerlast: 0.26375,
        simulationAnnual: 'yearly',
      })

      // Results should be different with different seeds
      expect(result1[0].simulation[2025].endkapital).not.toBe(result2[0].simulation[2025].endkapital)
    })

    test('should work with monthly simulation mode and random returns', () => {
      const elements = [createSparplanElement('2023-01-01', 12000)]
      const returnConfig: ReturnConfiguration = {
        mode: 'random',
        randomConfig: {
          averageReturn: 0.06,
          seed: 789,
        },
      }

      const result = simulate({
        startYear: 2023,
        endYear: 2024,
        elements,
        returnConfig,
        steuerlast: 0.26375,
        simulationAnnual: 'monthly',
      })

      expect(result[0].simulation[2023]).toBeDefined()
      expect(result[0].simulation[2024]).toBeDefined()

      // Should have valid numerical results
      const simulation = result[0].simulation[2023]
      expect(typeof simulation.endkapital).toBe('number')
      expect(simulation.endkapital).toBeGreaterThan(0)
    })

    test('should handle default fixed rate when none provided', () => {
      const elements = [createSparplanElement('2023-01-01', 10000)]
      const returnConfig: ReturnConfiguration = {
        mode: 'fixed',
        // No fixedRate provided, should use default
      }

      const result = simulate({
        startYear: 2023,
        endYear: 2024,
        elements,
        returnConfig,
        steuerlast: 0.26375,
        simulationAnnual: 'yearly',
      })

      const simulation = result[0].simulation[2023]
      expect(simulation).toBeDefined()
      expect(simulation.endkapital).toBeGreaterThan(0)
    })
  })
})
