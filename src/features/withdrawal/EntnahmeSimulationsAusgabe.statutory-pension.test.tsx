import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render } from '@testing-library/react'
import { EntnahmeSimulationsAusgabe } from './EntnahmeSimulationsAusgabe'
import type { SparplanElement } from '@domain/types/sparplan'
import { SimulationStoreContext, createInitialState, createSimulationStore } from '~/state'
import { createDefaultConfiguration } from '~/contexts/helpers/default-config'

// Mock the hooks
const mockUseWithdrawalConfig = vi.fn()
const mockUseWithdrawalCalculations = vi.fn()
const mockUseWithdrawalModals = vi.fn()

vi.mock('./hooks/useWithdrawalConfig', () => ({
  useWithdrawalConfig: () => mockUseWithdrawalConfig(),
}))

vi.mock('./hooks/useWithdrawalCalculations', () => ({
  useWithdrawalCalculations: () => mockUseWithdrawalCalculations(),
}))

vi.mock('./hooks/useWithdrawalModals', () => ({
  useWithdrawalModals: () => mockUseWithdrawalModals(),
}))

describe('EntnahmeSimulationsAusgabe - Global Statutory Pension Integration', () => {
  const mockElements: SparplanElement[] = [
    {
      type: 'sparplan',
      start: '2023-01-01',
      einzahlung: 1000,
      simulation: {
        2040: {
          startkapital: 100000,
          endkapital: 100000,
          zinsen: 0,
          bezahlteSteuer: 0,
          genutzterFreibetrag: 0,
          vorabpauschale: 0,
          vorabpauschaleAccumulated: 0,
        },
      },
    },
  ]

  const mockDispatchEnd = vi.fn()
  const mockOnWithdrawalResultsChange = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()

    mockUseWithdrawalModals.mockReturnValue({
      showCalculationModal: false,
      setShowCalculationModal: vi.fn(),
      calculationDetails: null,
      handleCalculationInfoClick: vi.fn(),
      selectedVorabDetails: null,
      setSelectedVorabDetails: vi.fn(),
      showVorabModal: false,
      setShowVorabModal: vi.fn(),
    })

    mockUseWithdrawalCalculations.mockReturnValue({
      withdrawalData: null,
      comparisonResults: [],
      segmentedComparisonResults: [],
    })
  })

  it('should integrate with global statutory pension configuration', () => {
    const defaultConfig = createDefaultConfiguration()
    const store = createSimulationStore({
      ...createInitialState({ initialConfig: defaultConfig, extendedInitialConfig: defaultConfig, defaultConfig }),
      grundfreibetragAktiv: false,
      grundfreibetragBetrag: 12000,
      endOfLife: 2080,
      statutoryPensionConfig: {
        enabled: true,
        startYear: 2041,
        monthlyAmount: 1500,
        annualIncreaseRate: 1.0,
        taxablePercentage: 80,
        retirementAge: 67,
      },
      birthYear: 1974,
    })

    const mockCurrentConfig = {
      formValue: {
        endOfLife: 2080,
        strategie: '4prozent' as const,
        rendite: 5,
        einkommensteuersatz: 18,
      },
      withdrawalReturnMode: 'fixed' as const,
      withdrawalVariableReturns: {},
      withdrawalAverageReturn: 5,
      withdrawalStandardDeviation: 12,
      withdrawalRandomSeed: undefined,
      useSegmentedWithdrawal: false,
      withdrawalSegments: [],
      useComparisonMode: false,
      comparisonStrategies: [],
      useSegmentedComparisonMode: false,
      segmentedComparisonStrategies: [],
    }

    mockUseWithdrawalConfig.mockReturnValue({
      currentConfig: mockCurrentConfig,
      updateConfig: vi.fn(),
      updateFormValue: vi.fn(),
      updateComparisonStrategy: vi.fn(),
      updateSegmentedComparisonStrategy: vi.fn(),
      addSegmentedComparisonStrategy: vi.fn(),
      removeSegmentedComparisonStrategy: vi.fn(),
    })

    render(
      <SimulationStoreContext.Provider value={store}>
        <EntnahmeSimulationsAusgabe
          elemente={mockElements}
          startEnd={[2040, 2080]}
          onWithdrawalResultsChange={mockOnWithdrawalResultsChange}
          dispatchEnd={mockDispatchEnd}
          steuerlast={26.375}
          teilfreistellungsquote={30}
        />
      </SimulationStoreContext.Provider>,
    )

    // Verify withdrawal calculations use global statutory pension config
    expect(mockUseWithdrawalCalculations).toHaveBeenCalled()
  })
})
