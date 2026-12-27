/**
 * Regression test for the one engine entry point `runPlan`.
 *
 * The screen (`useWithdrawalData`) and the export (`useDataExport`) must show the same
 * withdrawal result for one configuration. Before `runPlan`, each call site built the
 * parameters of `calculateWithdrawal` itself, and the export used other values.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { createElement, type ReactNode } from 'react'
import { useWithdrawalData } from '../features/withdrawal/hooks/useWithdrawalData'
import { useDataExport } from '~/features/export/hooks/useDataExport'
import { exportWithdrawalDataToCSV } from '~/infrastructure/export/data-export'
import type { SparplanElement } from '@domain/types/sparplan'
import type { WithdrawalConfiguration } from '~/infrastructure/storage/config-storage'
import type { WithdrawalResult } from '@domain/withdrawal'
import { SimulationStoreContext, createInitialState, createSimulationStore, type SimulationStoreState } from '~/state'
import { createDefaultConfiguration } from '~/contexts/helpers/default-config'

const mocks = vi.hoisted(() => ({ context: {} as Record<string, unknown> }))

vi.mock('../contexts/useSimulation', () => ({
  useSimulation: () => mocks.context,
}))

vi.mock('~/infrastructure/export/data-export', () => ({
  exportSavingsDataToCSV: vi.fn().mockReturnValue(''),
  exportWithdrawalDataToCSV: vi.fn().mockReturnValue(''),
  exportDataToMarkdown: vi.fn().mockReturnValue(''),
  generateCalculationExplanations: vi.fn().mockReturnValue(''),
  downloadTextAsFile: vi.fn(),
  copyTextToClipboard: vi.fn().mockResolvedValue(true),
}))

const START_OF_INDEPENDENCE = 2040
const END_OF_LIFE = 2060
const STEUERLAST_PERCENT = 26.375
const TEILFREISTELLUNG_PERCENT = 30

const savingsElements = [
  {
    start: new Date('2023-01-01').toISOString(),
    type: 'sparplan',
    einzahlung: 10000,
    simulation: {
      [START_OF_INDEPENDENCE]: {
        startkapital: 400000,
        endkapital: 500000,
        zinsen: 0,
        bezahlteSteuer: 0,
        genutzterFreibetrag: 0,
        vorabpauschale: 0,
        vorabpauschaleAccumulated: 0,
      },
    },
  },
] as unknown as SparplanElement[]

// One setting for each place where the call sites differed: inflation, Grundfreibetrag,
// withdrawal start year and the freibetrag per year.
const withdrawalConfig = {
  formValue: {
    strategie: '4prozent',
    rendite: 4,
    einkommensteuersatz: 30,
    monatlicheBetrag: 2000,
    variabelProzent: 4,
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
    steueroptimierteEntnahmeOptimizationMode: 'balanced',
    steueroptimierteEntnahmeFreibetragUtilizationTarget: 0.85,
    steueroptimierteEntnahmeRebalanceFrequency: 'yearly',
    inflationAktiv: true,
    inflationsrate: 2,
    withdrawalFrequency: 'yearly',
    guardrailsAktiv: false,
    guardrailsSchwelle: 20,
  },
  withdrawalReturnMode: 'fixed',
  withdrawalVariableReturns: {},
  withdrawalAverageReturn: 5,
  withdrawalStandardDeviation: 15,
  useSegmentedWithdrawal: false,
  withdrawalSegments: [],
  useComparisonMode: false,
  comparisonStrategies: [],
  useSegmentedComparisonMode: false,
  segmentedComparisonStrategies: [],
} as unknown as WithdrawalConfiguration

function finalCapital(result: WithdrawalResult): number {
  const finalYear = Math.max(...Object.keys(result).map(Number))
  return result[finalYear].endkapital
}

describe('plan consistency between screen and export', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.context = {
      simulationData: { sparplanElements: savingsElements },
      withdrawalResults: null,
      withdrawalConfig,
      sparplanElemente: [],
      sparplan: [],
      startEnd: [START_OF_INDEPENDENCE, END_OF_LIFE],
      endOfLife: END_OF_LIFE,
      rendite: 5,
      steuerlast: STEUERLAST_PERCENT,
      teilfreistellungsquote: TEILFREISTELLUNG_PERCENT,
      freibetragPerYear: { [START_OF_INDEPENDENCE + 1]: 1000 },
      simulationAnnual: 'yearly',
      steuerReduzierenEndkapitalEntspharphase: true,
      grundfreibetragAktiv: true,
      grundfreibetragBetrag: 11604,
      guenstigerPruefungAktiv: false,
      personalTaxRate: 25,
      lifeExpectancyTable: 'german_2020_22',
      planningMode: 'individual',
      birthYear: 1980,
    }
  })

  it('gives the same final capital on the screen and in the export', async () => {
    const defaultConfig = createDefaultConfiguration()
    const store = createSimulationStore({
      ...createInitialState({ initialConfig: defaultConfig, extendedInitialConfig: defaultConfig, defaultConfig }),
      ...(mocks.context as Partial<SimulationStoreState>),
    })
    const wrapper = ({ children }: { children: ReactNode }) =>
      createElement(SimulationStoreContext.Provider, { value: store }, children)

    const screen = renderHook(
      () =>
        useWithdrawalData(
          savingsElements,
          START_OF_INDEPENDENCE,
          withdrawalConfig,
          STEUERLAST_PERCENT / 100,
          TEILFREISTELLUNG_PERCENT / 100,
          null,
        ),
      { wrapper },
    )
    const exported = renderHook(() => useDataExport(), { wrapper })

    await act(async () => {
      await exported.result.current.exportWithdrawalDataCSV()
    })

    const screenResult = screen.result.current?.withdrawalResult
    const exportCall = vi.mocked(exportWithdrawalDataToCSV).mock.calls[0]
    const exportResult = exportCall?.[0].withdrawalData

    expect(screenResult).toBeTruthy()
    expect(exportResult).toBeTruthy()
    expect(exportResult).toEqual(screenResult)
    expect(finalCapital(exportResult!)).toBe(finalCapital(screenResult!))
  })

  it('gives a complete result in the export without a withdrawal form value', async () => {
    const defaultConfig = createDefaultConfiguration()
    const store = createSimulationStore({
      ...createInitialState({ initialConfig: defaultConfig, extendedInitialConfig: defaultConfig, defaultConfig }),
      ...(mocks.context as Partial<SimulationStoreState>),
      withdrawalConfig: {} as WithdrawalConfiguration,
    })
    const wrapper = ({ children }: { children: ReactNode }) =>
      createElement(SimulationStoreContext.Provider, { value: store }, children)
    const exported = renderHook(() => useDataExport(), { wrapper })

    await act(async () => {
      await exported.result.current.exportWithdrawalDataCSV()
    })

    const exportResult = vi.mocked(exportWithdrawalDataToCSV).mock.calls[0]?.[0].withdrawalData
    const years = Object.keys(exportResult ?? {}).map(Number)

    expect(Math.min(...years)).toBe(START_OF_INDEPENDENCE + 1)
    expect(Math.max(...years)).toBe(END_OF_LIFE)
  })
})
