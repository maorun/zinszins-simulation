/// <reference types="@testing-library/jest-dom" />
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { formatParametersForExport, copyParametersToClipboard } from './parameter-export'
import type { SimulationStoreState } from '~/state'

// Mock the navigator.clipboard API
const mockClipboard = {
  writeText: vi.fn(),
}

Object.assign(navigator, {
  clipboard: mockClipboard,
})

function createMockStateFields() {
  return {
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
    inflationAktivSparphase: true,
    inflationsrateSparphase: 2.5,
    startEnd: [2023, 2040] as [number, number],
    sparplan: [],
    simulationAnnual: 'yearly' as const,
    endOfLife: 2080,
    lifeExpectancyTable: 'german_2020_22' as const,
    customLifeExpectancy: undefined,
    withdrawalConfig: null,
    sparplanElemente: [],
    simulationData: {},
    isLoading: false,
    withdrawalResults: null,
  }
}

function createMockContext(): SimulationStoreState {
  return {
    ...createMockStateFields(),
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
    setEndOfLife: vi.fn(),
    setLifeExpectancyTable: vi.fn(),
    setCustomLifeExpectancy: vi.fn(),
  } as unknown as SimulationStoreState
}

function createBucketWithdrawalConfig(
  segment: Record<string, unknown>,
): SimulationStoreState['withdrawalConfig'] {
  return {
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
      steueroptimierteEntnahmeBaseWithdrawalRate: 0.04,
      steueroptimierteEntnahmeTargetTaxRate: 0.26375,
      steueroptimierteEntnahmeOptimizationMode: 'balanced' as const,
      steueroptimierteEntnahmeFreibetragUtilizationTarget: 0.85,
      steueroptimierteEntnahmeRebalanceFrequency: 'yearly' as const,
      grundfreibetragAktiv: false,
      grundfreibetragBetrag: 11000,
      einkommensteuersatz: 28,
    },
    withdrawalReturnMode: 'fixed',
    withdrawalVariableReturns: {},
    withdrawalAverageReturn: 5.0,
    withdrawalStandardDeviation: 15,
    withdrawalRandomSeed: undefined,
    useSegmentedWithdrawal: true,
    withdrawalSegments: [segment],
    useComparisonMode: false,
    comparisonStrategies: [],
    useSegmentedComparisonMode: false,
    segmentedComparisonStrategies: [],
  } as unknown as SimulationStoreState['withdrawalConfig']
}

describe('Parameter Export', () => {
  let mockContext: SimulationStoreState

  beforeEach(() => {
    mockClipboard.writeText.mockReset()
    mockContext = createMockContext()
  })

  describe('formatParametersForExport (continued)', () => {
    it('should include bucket strategy configuration in segmented withdrawal', () => {
      mockContext.withdrawalConfig = createBucketWithdrawalConfig({
        id: 'bucket_phase',
        name: 'Hauptphase',
        startYear: 2036,
        endYear: 2045,
        strategy: 'bucket_strategie',
        withdrawalFrequency: 'monthly',
        returnConfig: { mode: 'fixed', fixedRate: 0.05 },
        bucketConfig: {
          initialCashCushion: 20000,
          refillThreshold: 5000,
          refillPercentage: 0.5,
          baseWithdrawalRate: 0.04,
          subStrategy: 'monatlich_fest',
          monatlicheBetrag: 2000,
        },
        inflationConfig: { inflationRate: 0.02 },
        steuerReduzierenEndkapital: true,
      })

      const result = formatParametersForExport(mockContext)

      expect(result).toContain('Segmentierte Entnahme: Ja')
      expect(result).toContain('Anzahl Segmente: 1')
      expect(result).toContain('Segment-Details:')
      expect(result).toContain('Segment 1 (Hauptphase):')
      expect(result).toContain('Zeitraum: 2036 - 2045')
      expect(result).toContain('Strategie: Drei-Eimer-Strategie')
      expect(result).toContain('Häufigkeit: Monatlich')
      expect(result).toContain('Rendite-Modus: Fest')
      expect(result).toContain('Rendite: 5.00 %')
      expect(result).toContain('Sub-Strategie: Monatlich fest')
      expect(result).toContain('Initiales Cash-Polster: 20.000,00\u00A0€')
      expect(result).toContain('Auffüll-Schwellenwert: 5.000,00\u00A0€')
      expect(result).toContain('Auffüll-Anteil: 50 %')
      expect(result).toContain('Monatlicher Betrag: 2.000,00\u00A0€')
      expect(result).toContain('Inflation: 2.00 %')
      expect(result).toContain('Steuerreduzierung: Ja')
    })

    it('should include bucket strategy with dynamic sub-strategy configuration', () => {
      mockContext.withdrawalConfig = createBucketWithdrawalConfig({
        id: 'bucket_dynamic_phase',
        name: 'Dynamische Phase',
        startYear: 2050,
        endYear: 2080,
        strategy: 'bucket_strategie',
        withdrawalFrequency: 'monthly',
        returnConfig: { mode: 'fixed', fixedRate: 0.05 },
        bucketConfig: {
          initialCashCushion: 30000,
          refillThreshold: 7500,
          refillPercentage: 0.3,
          baseWithdrawalRate: 0.04,
          subStrategy: 'dynamisch',
          dynamischBasisrate: 4.5,
          dynamischObereSchwell: 8.5,
          dynamischObereAnpassung: 10,
          dynamischUntereSchwell: 1.5,
          dynamischUntereAnpassung: -8,
        },
        inflationConfig: { inflationRate: 0.02 },
        steuerReduzierenEndkapital: true,
      })

      const result = formatParametersForExport(mockContext)

      expect(result).toContain('Strategie: Drei-Eimer-Strategie')
      expect(result).toContain('Sub-Strategie: Dynamische Strategie')
      expect(result).toContain('Initiales Cash-Polster: 30.000,00\u00A0€')
      expect(result).toContain('Auffüll-Schwellenwert: 7.500,00\u00A0€')
      expect(result).toContain('Auffüll-Anteil: 30 %')
      expect(result).toContain('Dynamische Basisrate: 4.50 %')
      expect(result).toContain('Obere Schwelle: 8.50 %')
      expect(result).toContain('Obere Anpassung: 10.00 %')
      expect(result).toContain('Untere Schwelle: 1.50 %')
      expect(result).toContain('Untere Anpassung: -8.00 %')
    })
  })

  describe('copyParametersToClipboard', () => {
    it('should successfully copy parameters to clipboard', async () => {
      mockClipboard.writeText.mockResolvedValue(undefined)

      const result = await copyParametersToClipboard(mockContext)

      expect(result).toBe(true)
      expect(mockClipboard.writeText).toHaveBeenCalledOnce()
    })

    it('should handle clipboard errors gracefully', async () => {
      const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
      mockClipboard.writeText.mockRejectedValue(new Error('Clipboard access denied'))

      const result = await copyParametersToClipboard(mockContext)

      expect(result).toBe(false)
      expect(consoleErrorSpy).toHaveBeenCalledWith('Failed to copy parameters to clipboard:', expect.any(Error))
    })
  })
})
