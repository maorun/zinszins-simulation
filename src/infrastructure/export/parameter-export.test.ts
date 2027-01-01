/// <reference types="@testing-library/jest-dom" />
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { createParameterExport, formatParametersForExport, parseParameterImport } from './parameter-export'
import type { SimulationStoreState } from '~/state'

// Mock the navigator.clipboard API
const mockClipboard = {
  writeText: vi.fn(),
}

Object.assign(navigator, {
  clipboard: mockClipboard,
})

describe('Parameter Export', () => {
  let mockContext: SimulationStoreState

  beforeEach(() => {
    mockClipboard.writeText.mockReset()

    // Create a minimal mock context with required properties
    mockContext = {
      rendite: 5.0,
      steuerlast: 26.375,
      teilfreistellungsquote: 30.0,
      freibetragPerYear: { 2023: 2000 },
      steuerReduzierenEndkapitalSparphase: true,
      steuerReduzierenEndkapitalEntspharphase: false,
      grundfreibetragAktiv: false,
      grundfreibetragBetrag: 11604,
      grundfreibetragManuell: false,
      returnMode: 'fixed' as const,
      averageReturn: 7.0,
      standardDeviation: 15.0,
      variableReturns: {},
      // Inflation settings for savings phase
      inflationAktivSparphase: true,
      inflationsrateSparphase: 2.5,
      startEnd: [2023, 2040] as [number, number],
      sparplan: [],
      simulationAnnual: 'yearly' as const,
      // Global End of Life and life expectancy settings
      endOfLife: 2080,
      lifeExpectancyTable: 'german_2020_22' as const,
      customLifeExpectancy: undefined,
      withdrawalConfig: null,
      // Mock functions (not used in formatting)
      setRendite: vi.fn(),
      setSteuerlast: vi.fn(),
      setTeilfreistellungsquote: vi.fn(),
      setFreibetragPerYear: vi.fn(),
      setSteuerReduzierenEndkapitalSparphase: vi.fn(),
      setSteuerReduzierenEndkapitalEntspharphase: vi.fn(),
      setGrundfreibetragAktiv: vi.fn(),
      setGrundfreibetragBetrag: vi.fn(),
      setReturnMode: vi.fn(),
      setAverageReturn: vi.fn(),
      setStandardDeviation: vi.fn(),
      setRandomSeed: vi.fn(),
      setVariableReturns: vi.fn(),
      // Inflation setter functions
      setInflationAktivSparphase: vi.fn(),
      setInflationsrateSparphase: vi.fn(),
      setStartEnd: vi.fn(),
      setSparplan: vi.fn(),
      setSimulationAnnual: vi.fn(),
      setSparplanElemente: vi.fn(),
      setWithdrawalResults: vi.fn(),
      performSimulation: vi.fn(),
      saveCurrentConfiguration: vi.fn(),
      loadSavedConfiguration: vi.fn(),
      resetToDefaults: vi.fn(),
      setWithdrawalConfig: vi.fn(),
      sparplanElemente: [],
      simulationData: {},
      isLoading: false,
      withdrawalResults: null,
      // Global End of Life setters
      setEndOfLife: vi.fn(),
      setLifeExpectancyTable: vi.fn(),
      setCustomLifeExpectancy: vi.fn(),
    } as any
  })

  describe('formatParametersForExport', () => {
    it('should format basic financial parameters correctly', () => {
      const result = formatParametersForExport(mockContext)

      expect(result).toContain('Rendite: 5.00 %')
      expect(result).toContain('Kapitalertragsteuer: 26.38 %')
      expect(result).toContain('Teilfreistellungsquote: 30.00 %')
    })

    describe('JSON parameter import/export', () => {
      it('round-trips the current configuration', () => {
        const file = createParameterExport(mockContext)
        const imported = parseParameterImport(JSON.stringify(file))

        expect(file.version).toBe(1)
        expect(imported.startEnd).toEqual([2023, 2040])
        expect(imported.rendite).toBe(5)
      })

      it('rejects malformed JSON and incomplete configurations', () => {
        expect(() => parseParameterImport('not json')).toThrow('gültiges JSON')
        expect(() => parseParameterImport(JSON.stringify({ configuration: { rendite: 5 } }))).toThrow(
          'keine gültige Simulation-Konfiguration',
        )
      })
    })

    it('should format time range and simulation settings', () => {
      const result = formatParametersForExport(mockContext)

      expect(result).toContain('Zeitraum: 2023 - 2040')
      expect(result).toContain('Simulationsmodus: Jährlich')
      expect(result).toContain('Rendite-Modus: Fest')
    })

    it('should format tax allowances with Euro currency', () => {
      const result = formatParametersForExport(mockContext)

      expect(result).toContain('Freibeträge pro Jahr:')
      expect(result).toContain('  2023: 2.000,00\u00A0€') // Note: \u00A0 is non-breaking space from German locale formatting
    })

    it('should format inflation settings for savings phase when enabled', () => {
      const result = formatParametersForExport(mockContext)

      expect(result).toContain('Inflation Sparphase: Ja')
      expect(result).toContain('Inflationsrate Sparphase: 2.50 %')
    })

    it('should format inflation settings for savings phase when disabled', () => {
      mockContext.inflationAktivSparphase = false

      const result = formatParametersForExport(mockContext)

      expect(result).toContain('Inflation Sparphase: Nein')
      expect(result).not.toContain('Inflationsrate Sparphase:')
    })

    it('should handle context without optional configurations', () => {
      mockContext.freibetragPerYear = {}
      mockContext.sparplan = []
      mockContext.withdrawalConfig = null

      const result = formatParametersForExport(mockContext)

      expect(result).toContain('Rendite: 5.00 %')
      expect(result).not.toContain('Freibeträge pro Jahr:')
      expect(result).not.toContain('Sparpläne:')
      // Withdrawal configuration should always be included, even when null
      expect(result).toContain('Entnahme-Konfiguration:')
      expect(result).toContain('Lebensende: 2040 (Standard)')
      expect(result).toContain('Strategie: 4% Regel (Standard)')
    })

    it('should include withdrawal parameters even when no config exists', () => {
      mockContext.withdrawalConfig = null

      const result = formatParametersForExport(mockContext)

      expect(result).toContain('Entnahme-Konfiguration:')
      expect(result).toContain('Lebensende: 2040 (Standard)')
      expect(result).toContain('Strategie: 4% Regel (Standard)')
      expect(result).toContain('Entnahme-Rendite: 5.00 % (Standard)')
      expect(result).toContain('Entnahme-Häufigkeit: Jährlich (Standard)')
      expect(result).toContain('Inflation aktiv: Nein (Standard)')
      expect(result).toContain('Grundfreibetrag aktiv: Nein (Standard)')
      expect(result).toContain('Entnahme-Rendite-Modus: Fest (Standard)')
    })

    it('should show Grundfreibetrag status based on global context when active', () => {
      mockContext.grundfreibetragAktiv = true
      mockContext.grundfreibetragBetrag = 12000
      mockContext.withdrawalConfig = null

      const result = formatParametersForExport(mockContext)

      expect(result).toContain('Grundfreibetrag aktiv: Ja')
    })

    it('should include full withdrawal parameters when config exists', () => {
      // Set Grundfreibetrag in global context (not form value)
      mockContext.grundfreibetragAktiv = true
      mockContext.grundfreibetragBetrag = 11000
      mockContext.grundfreibetragManuell = true
      mockContext.withdrawalConfig = {
        formValue: {
          strategie: 'monatlich_fest',
          rendite: 4.5,
          withdrawalFrequency: 'monthly',
          inflationAktiv: true,
          inflationsrate: 2.5,
          monatlicheBetrag: 3000,
          guardrailsAktiv: true,
          guardrailsSchwelle: 15,
          variabelProzent: 5,
          dynamischBasisrate: 4,
          dynamischObereSchwell: 8,
          dynamischObereAnpassung: 5,
          dynamischUntereSchwell: 2,
          dynamischUntereAnpassung: -5,
          rmdStartAge: 65,
          kapitalerhaltNominalReturn: 7,
          kapitalerhaltInflationRate: 2,
          steueroptimierteEntnahmeBaseWithdrawalRate: 0.04,
          steueroptimierteEntnahmeTargetTaxRate: 0.26375,
          steueroptimierteEntnahmeOptimizationMode: 'balanced' as const,
          steueroptimierteEntnahmeFreibetragUtilizationTarget: 0.85,
          steueroptimierteEntnahmeRebalanceFrequency: 'yearly' as const,
          einkommensteuersatz: 28,
        },
        withdrawalReturnMode: 'random',
        withdrawalVariableReturns: {},
        withdrawalAverageReturn: 6.5,
        withdrawalStandardDeviation: 18,
        withdrawalRandomSeed: 12345,
        useSegmentedWithdrawal: false,
        withdrawalSegments: [],
        useComparisonMode: false,
        comparisonStrategies: [],
        useSegmentedComparisonMode: false,
        segmentedComparisonStrategies: [],
      }

      const result = formatParametersForExport(mockContext)

      expect(result).toContain('Entnahme-Konfiguration:')
      expect(result).toContain('Lebensende: 2080')
      expect(result).toContain('Strategie: Monatliche Entnahme')
      expect(result).toContain('Entnahme-Rendite: 4.50 %')
      expect(result).toContain('Entnahme-Häufigkeit: Monatlich')
      expect(result).toContain('Inflation aktiv: Ja (2.50 %)')
      expect(result).toContain('Monatlicher Betrag: 3.000,00\u00A0€')
      expect(result).toContain('Guardrails aktiv: Ja (15.0 %)')
      expect(result).toContain('Grundfreibetrag aktiv: Ja')
      expect(result).toContain('Grundfreibetrag: 11.000,00\u00A0€')

      // The official mode names the mode instead of the stored amount
      mockContext.grundfreibetragManuell = false
      const officialResult = formatParametersForExport(mockContext)
      expect(officialResult).toContain('Grundfreibetrag: Offizieller Wert je Steuerjahr')
      expect(officialResult).not.toContain('11.000,00')
      expect(result).toContain('Einkommensteuersatz: 28.00 %')
      expect(result).toContain('Entnahme-Rendite-Modus: Zufällig')
      expect(result).toContain('Entnahme-Durchschnittsrendite: 6.50 %')
      expect(result).toContain('Entnahme-Standardabweichung: 18.00 %')
    })

    it('should include detailed segmented withdrawal configuration', () => {
      mockContext.withdrawalConfig = {
        formValue: {
          strategie: '4prozent',
          rendite: 5.0,
          withdrawalFrequency: 'yearly',
          inflationAktiv: false,
          inflationsrate: 2.0,
          monatlicheBetrag: 3000,
          guardrailsAktiv: false,
          guardrailsSchwelle: 15,
          variabelProzent: 5,
          dynamischBasisrate: 4,
          dynamischObereSchwell: 8,
          dynamischObereAnpassung: 5,
          dynamischUntereSchwell: 2,
          dynamischUntereAnpassung: -5,
          rmdStartAge: 65,
          kapitalerhaltNominalReturn: 7,
          kapitalerhaltInflationRate: 2,
          grundfreibetragAktiv: false,
          grundfreibetragBetrag: 11000,
          steueroptimierteEntnahmeBaseWithdrawalRate: 0.04,
          steueroptimierteEntnahmeTargetTaxRate: 0.26375,
          steueroptimierteEntnahmeOptimizationMode: 'balanced' as const,
          steueroptimierteEntnahmeFreibetragUtilizationTarget: 0.85,
          steueroptimierteEntnahmeRebalanceFrequency: 'yearly' as const,
          einkommensteuersatz: 28,
        },
        withdrawalReturnMode: 'fixed',
        withdrawalVariableReturns: {},
        withdrawalAverageReturn: 6.5,
        withdrawalStandardDeviation: 18,
        withdrawalRandomSeed: undefined,
        useSegmentedWithdrawal: true,
        withdrawalSegments: [
          {
            id: 'phase1',
            name: 'Frühphase',
            startYear: 2040,
            endYear: 2060,
            strategy: 'variabel_prozent',
            withdrawalFrequency: 'yearly',
            returnConfig: {
              mode: 'fixed',
              fixedRate: 0.06,
            },
            customPercentage: 3.5,
            inflationConfig: {
              inflationRate: 0.02,
            },
            steuerReduzierenEndkapital: true,
          },
          {
            id: 'phase2',
            name: 'Spätphase',
            startYear: 2061,
            endYear: 2080,
            strategy: 'monatlich_fest',
            withdrawalFrequency: 'monthly',
            returnConfig: {
              mode: 'random',
              randomConfig: {
                averageReturn: 0.04,
                standardDeviation: 0.12,
              },
            },
            monthlyConfig: {
              monthlyAmount: 2500,
              enableGuardrails: true,
              guardrailsThreshold: 20.0,
            },
            inflationConfig: {
              inflationRate: 0.025,
            },
            steuerReduzierenEndkapital: false,
          },
        ],
        useComparisonMode: false,
        comparisonStrategies: [],
        useSegmentedComparisonMode: false,
        segmentedComparisonStrategies: [],
      }

      const result = formatParametersForExport(mockContext)

      expect(result).toContain('Segmentierte Entnahme: Ja')
      expect(result).toContain('Anzahl Segmente: 2')
      expect(result).toContain('Segment-Details:')

      // First segment details
      expect(result).toContain('Segment 1 (Frühphase):')
      expect(result).toContain('Zeitraum: 2040 - 2060')
      expect(result).toContain('Strategie: Variabler Prozentsatz')
      expect(result).toContain('Häufigkeit: Jährlich')
      expect(result).toContain('Rendite-Modus: Fest')
      expect(result).toContain('Rendite: 6.00 %')
      expect(result).toContain('Variabler Prozentsatz: 3.50 %')
      expect(result).toContain('Inflation: 2.00 %')
      // Note: Einkommensteuersatz was removed from segments as progressive tax is now used
      expect(result).toContain('Steuerreduzierung: Ja')

      // Second segment details
      expect(result).toContain('Segment 2 (Spätphase):')
      expect(result).toContain('Zeitraum: 2061 - 2080')
      expect(result).toContain('Strategie: Monatliche Entnahme')
      expect(result).toContain('Häufigkeit: Monatlich')
      expect(result).toContain('Rendite-Modus: Zufällig')
      expect(result).toContain('Durchschnittsrendite: 4.00 %')
      expect(result).toContain('Standardabweichung: 12.00 %')
      expect(result).toContain('Monatlicher Betrag: 2.500,00\u00A0€')
      expect(result).toContain('Guardrails: 20.0 %')
      expect(result).toContain('Inflation: 2.50 %')
      expect(result).toContain('Steuerreduzierung: Nein')
    })

  })
})
