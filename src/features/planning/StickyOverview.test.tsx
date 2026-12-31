import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { StickyOverview } from './StickyOverview'
import { StickyBottomOverview } from './StickyBottomOverview'
import { HiddenSectionsBar } from '../shell/HiddenSectionsBar'
import { DashboardPreferencesProvider } from '../../contexts/DashboardPreferencesProvider'
import { SimulationStoreContext, createInitialState, createSimulationStore } from '~/state'
import { createDefaultConfiguration } from '~/contexts/helpers/default-config'
import { getEnhancedOverviewSummary } from '../../utils/enhanced-summary'

vi.mock('../../utils/enhanced-summary')

describe('StickyOverview - Independent Visibility', () => {
  const mockOverviewRef = { current: document.createElement('div') }
  const mockGetEnhancedOverviewSummary = vi.mocked(getEnhancedOverviewSummary)

  const mockSimulationData = {
    sparplanElements: [{ start: '2025-01-01', amount: 2000 }],
  }

  const mockEnhancedSummary = {
    endkapital: 561391.6,
    startkapital: 369057.85,
    zinsen: 192333.75,
    renditeAnsparphase: 2.84,
    endkapitalEntspharphase: 450000.0,
    monatlicheAuszahlung: 2500.0,
    jahreEntspharphase: 30,
  }

  const renderWithProviders = () => {
    const defaultConfig = createDefaultConfiguration()
    const store = createSimulationStore({
      ...createInitialState({ initialConfig: defaultConfig, extendedInitialConfig: defaultConfig, defaultConfig }),
      simulationData: mockSimulationData as never,
      startEnd: [2040, 2080],
    })

    return render(
      <SimulationStoreContext.Provider value={store}>
        <DashboardPreferencesProvider>
          <HiddenSectionsBar />
          <StickyOverview overviewElementRef={mockOverviewRef} />
          <StickyBottomOverview overviewElementRef={mockOverviewRef} />
        </DashboardPreferencesProvider>
      </SimulationStoreContext.Provider>,
    )
  }

  beforeEach(() => {
    localStorage.clear()
    mockGetEnhancedOverviewSummary.mockReturnValue(mockEnhancedSummary as never)
    mockOverviewRef.current.getBoundingClientRect = () =>
      ({
        bottom: -10,
        top: -200,
        left: 0,
        right: 1000,
        width: 1000,
        height: 190,
        x: 0,
        y: -200,
        toJSON: () => ({}),
      }) as DOMRect
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  it('hides sticky header independently of sticky footer and re-enables it via HiddenSectionsBar', () => {
    renderWithProviders()

    expect(screen.getByText(/Ansparphase/)).toBeInTheDocument()
    expect(screen.getByText(/Entsparphase/)).toBeInTheDocument()

    // Hide only Sticky-Header
    fireEvent.click(screen.getByRole('button', { name: 'Sticky-Header ausblenden' }))

    expect(screen.queryByText(/Ansparphase/)).not.toBeInTheDocument()
    expect(screen.getByText(/Entsparphase/)).toBeInTheDocument()
    expect(screen.getByTestId('hidden-sections-bar')).toHaveTextContent('Ausgeblendet (1):')

    // Re-enable Sticky-Header
    fireEvent.click(screen.getByRole('button', { name: 'Sticky-Header' }))

    expect(screen.getByText(/Ansparphase/)).toBeInTheDocument()
    expect(screen.getByText(/Entsparphase/)).toBeInTheDocument()
    expect(screen.queryByTestId('hidden-sections-bar')).not.toBeInTheDocument()
  })
})
