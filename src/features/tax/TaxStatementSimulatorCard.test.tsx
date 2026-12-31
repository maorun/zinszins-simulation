/**
 * Tests for TaxStatementSimulatorCard component
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { DashboardPreferencesProvider } from '~/contexts/DashboardPreferencesProvider'
import { TaxStatementSimulatorCard } from './TaxStatementSimulatorCard'

const mockUseSimulationResults = vi.fn()

// Mock state slice hooks
vi.mock('~/state', () => ({
  useSimulationResults: () => mockUseSimulationResults(),
  useTaxConfig: () => ({
    steuerlast: 0.26375,
    teilfreistellungsquote: 0.3,
    kirchensteuerAktiv: false,
    kirchensteuersatz: 0,
    freibetragPerYear: { 2024: 1000, 2025: 1000 },
  }),
}))

const defaultSimulationResults = {
  simulationData: {
    sparplanElements: [
      {
        type: 'sparplan',
        start: '2024-01-01',
        einzahlung: 1000,
        simulation: {
          2024: {
            startkapital: 100000,
            zinsen: 5000,
            endkapital: 105000,
            bezahlteSteuer: 789.375,
            genutzterFreibetrag: 1000,
            vorabpauschale: 245.5,
            vorabpauschaleAccumulated: 245.5,
          },
          2025: {
            startkapital: 105000,
            zinsen: 5250,
            endkapital: 110250,
            bezahlteSteuer: 855.46875,
            genutzterFreibetrag: 1000,
            vorabpauschale: 257.775,
            vorabpauschaleAccumulated: 503.275,
          },
        },
      },
    ],
  },
  isLoading: false,
  withdrawalResults: null,
}

describe('TaxStatementSimulatorCard', () => {
  beforeEach(() => {
    localStorage.clear()
    mockUseSimulationResults.mockReturnValue(defaultSimulationResults)
  })

  const renderComponent = () => {
    return render(<TaxStatementSimulatorCard />)
  }

  describe('Component Rendering', () => {
    it('should render card header with title', () => {
      renderComponent()

      expect(screen.getByText(/Steuerbescheinigung-Simulator/)).toBeInTheDocument()
    })

    it('should render without crashing when simulation data is available', () => {
      const { container } = renderComponent()
      expect(container).toBeInTheDocument()
    })

    it('hides the card when clicking ausblenden and persists to localStorage', () => {
      render(
        <DashboardPreferencesProvider>
          <TaxStatementSimulatorCard />
        </DashboardPreferencesProvider>,
      )

      expect(screen.getByText(/Steuerbescheinigung-Simulator/)).toBeInTheDocument()

      fireEvent.click(screen.getByRole('button', { name: 'Steuerbescheinigung-Simulator ausblenden' }))

      expect(screen.queryByText(/Steuerbescheinigung-Simulator/)).not.toBeInTheDocument()
      const stored = JSON.parse(localStorage.getItem('dashboard-preferences') || '{}')
      expect(stored.hiddenCards).toContainEqual({
        id: 'tax-statement-simulator',
        title: 'Steuerbescheinigung-Simulator',
      })
    })

    it('renders no orphan hide button when simulation data is null', () => {
      mockUseSimulationResults.mockReturnValue({
        simulationData: null,
        isLoading: false,
        withdrawalResults: null,
      })

      render(
        <DashboardPreferencesProvider>
          <TaxStatementSimulatorCard />
        </DashboardPreferencesProvider>,
      )

      expect(screen.queryByRole('button', { name: 'Steuerbescheinigung-Simulator ausblenden' })).not.toBeInTheDocument()
    })
  })
})
