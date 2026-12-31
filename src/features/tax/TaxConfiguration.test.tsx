/// <reference types="@testing-library/jest-dom" />
import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import TaxConfiguration from './TaxConfiguration'
import { GERMAN_TAX_CONSTANTS, getGrundfreibetragForPlanningMode } from '@domain/steuer'
import { getGrundfreibetragForYear, LATEST_TAX_YEAR } from '@domain/tax-years'

// Mock useSimulation hook
const mockUseSimulation = {
  performSimulation: vi.fn(),
  steuerlast: 26.375,
  setSteuerlast: vi.fn(),
  teilfreistellungsquote: 30,
  setTeilfreistellungsquote: vi.fn(),
  freibetragPerYear: { 2023: 2000 },
  setFreibetragPerYear: vi.fn(),
  steuerReduzierenEndkapitalSparphase: true,
  setSteuerReduzierenEndkapitalSparphase: vi.fn(),
  steuerReduzierenEndkapitalEntspharphase: true,
  setSteuerReduzierenEndkapitalEntspharphase: vi.fn(),
  grundfreibetragAktiv: true,
  setGrundfreibetragAktiv: vi.fn(),
  grundfreibetragBetrag: GERMAN_TAX_CONSTANTS.GRUNDFREIBETRAG_INDIVIDUAL as number,
  setGrundfreibetragBetrag: vi.fn(),
  grundfreibetragManuell: false,
  setGrundfreibetragManuell: vi.fn(),
  freistellungsauftragAccounts: [],
  setFreistellungsauftragAccounts: vi.fn(),
}

vi.mock('~/state', async importOriginal => {
  const actual = await importOriginal<typeof import('~/state')>()
  return {
    ...actual,
    useTaxConfig: () => mockUseSimulation,
    useSimulationSetters: () => mockUseSimulation,
    usePerformSimulation: () => mockUseSimulation.performSimulation,
    useSimulationResults: () => ({ simulationData: null, isLoading: false, withdrawalResults: null }),
  }
})

import { SimulationProvider } from '~/contexts/SimulationContext'
import { DashboardPreferencesProvider } from '~/contexts/DashboardPreferencesProvider'

// Mock BasiszinsConfiguration to avoid complex dependencies
vi.mock('./BasiszinsConfiguration', () => ({
  default: () => <div data-testid="basiszins-configuration">BasiszinsConfiguration</div>,
}))

// Helper function to expand the Grundfreibetrag section
const expandGrundfreibetragSection = async () => {
  const grundfreibetragTrigger = screen.getByText('🏠 Grundfreibetrag-Konfiguration')
  fireEvent.click(grundfreibetragTrigger)
}

describe('TaxConfiguration - Planning Mode Integration', () => {
  beforeEach(() => {
    // Reset all mocks to default state before each test
    vi.clearAllMocks()

    // Ensure consistent mock state
    vi.mocked(mockUseSimulation).grundfreibetragAktiv = true
    vi.mocked(mockUseSimulation).grundfreibetragManuell = true
    vi.mocked(mockUseSimulation).grundfreibetragBetrag = getGrundfreibetragForPlanningMode('individual')
  })
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('displays individual planning mode values correctly', async () => {
    render(
      <SimulationProvider>
        <TaxConfiguration planningMode="individual" />
      </SimulationProvider>,
    )

    await expandGrundfreibetragSection()

    // Should show individual-specific values - look for them in the context where they appear
    expect(screen.getByText(/Reset \(Einzelpersonen\)/)).toBeInTheDocument()
    expect(screen.getByText(/Empfohlener Wert für.*Einzelpersonen.*12,348/)).toBeInTheDocument()
  })

  it('displays couple planning mode values correctly', async () => {
    render(
      <SimulationProvider>
        <TaxConfiguration planningMode="couple" />
      </SimulationProvider>,
    )

    await expandGrundfreibetragSection()

    // Should show couple-specific values - look for them in the context where they appear
    expect(screen.getByText(/Reset \(Paare\)/)).toBeInTheDocument()
    expect(screen.getByText(/Empfohlener Wert für.*Paare.*24,696/)).toBeInTheDocument()
  })

  it('sets correct Grundfreibetrag when activating for individual', async () => {
    // Reset the mock state to simulate the switch being off initially
    vi.mocked(mockUseSimulation).grundfreibetragAktiv = false

    render(
      <SimulationProvider>
        <TaxConfiguration planningMode="individual" />
      </SimulationProvider>,
    )

    await expandGrundfreibetragSection()

    // Click on the Grundfreibetrag switch using its ID
    const grundfreibetragSwitch = screen.getByRole('switch', { name: /Grundfreibetrag berücksichtigen/i })
    fireEvent.click(grundfreibetragSwitch)

    // Should set to individual value
    expect(mockUseSimulation.setGrundfreibetragBetrag).toHaveBeenCalledWith(
      getGrundfreibetragForPlanningMode('individual'),
    )
  })

  it('sets correct Grundfreibetrag when activating for couple', async () => {
    // Reset the mock state to simulate the switch being off initially
    vi.mocked(mockUseSimulation).grundfreibetragAktiv = false

    render(
      <SimulationProvider>
        <TaxConfiguration planningMode="couple" />
      </SimulationProvider>,
    )

    await expandGrundfreibetragSection()

    // Click on the Grundfreibetrag switch using its ID
    const grundfreibetragSwitch = screen.getByRole('switch', { name: /Grundfreibetrag berücksichtigen/i })
    fireEvent.click(grundfreibetragSwitch)

    // Should set to couple value
    expect(mockUseSimulation.setGrundfreibetragBetrag).toHaveBeenCalledWith(getGrundfreibetragForPlanningMode('couple'))
  })

  it('shows correct reset button text for individual', async () => {
    render(
      <SimulationProvider>
        <TaxConfiguration planningMode="individual" />
      </SimulationProvider>,
    )

    await expandGrundfreibetragSection()

    // Should show "Reset (Einzelpersonen)" button
    expect(screen.getByText(/Reset \(Einzelpersonen\)/)).toBeInTheDocument()
  })

  it('shows correct reset button text for couple', async () => {
    render(
      <SimulationProvider>
        <TaxConfiguration planningMode="couple" />
      </SimulationProvider>,
    )

    await expandGrundfreibetragSection()

    // Should show "Reset (Paare)" button
    expect(screen.getByText(/Reset \(Paare\)/)).toBeInTheDocument()
  })

  it('resets to correct value when reset button is clicked for individual', async () => {
    render(
      <SimulationProvider>
        <TaxConfiguration planningMode="individual" />
      </SimulationProvider>,
    )

    await expandGrundfreibetragSection()

    // Click reset button
    const resetButton = screen.getByText(/Reset \(/)
    fireEvent.click(resetButton)

    // Should reset to the individual value of the current tax year
    expect(mockUseSimulation.setGrundfreibetragBetrag).toHaveBeenCalledWith(12348)
    expect(mockUseSimulation.performSimulation).toHaveBeenCalled()
  })

  it('resets to correct value when reset button is clicked for couple', async () => {
    render(
      <SimulationProvider>
        <TaxConfiguration planningMode="couple" />
      </SimulationProvider>,
    )

    await expandGrundfreibetragSection()

    // Click reset button
    const resetButton = screen.getByText(/Reset \(/)
    fireEvent.click(resetButton)

    // Should reset to the couple value of the current tax year
    expect(mockUseSimulation.setGrundfreibetragBetrag).toHaveBeenCalledWith(24696)
    expect(mockUseSimulation.performSimulation).toHaveBeenCalled()
  })

  it('defaults to individual planning mode when no prop is provided', async () => {
    render(
      <SimulationProvider>
        <TaxConfiguration />
      </SimulationProvider>,
    )

    await expandGrundfreibetragSection()

    // Should default to individual values - look for text in the reset button
    expect(screen.getByText(/Reset \(Einzelpersonen\)/)).toBeInTheDocument()
    expect(screen.getByText(/12,348/)).toBeInTheDocument()
  })

  it('displays planning mode explanation text', async () => {
    // Ensure Grundfreibetrag is activated for this test so the explanation text is visible
    vi.mocked(mockUseSimulation).grundfreibetragAktiv = true

    render(
      <SimulationProvider>
        <TaxConfiguration planningMode="couple" />
      </SimulationProvider>,
    )

    await expandGrundfreibetragSection()

    // Should show explanation about automatic planning mode setting
    expect(screen.getByText(/Die Simulation verwendet den manuellen Wert für jedes Entnahmejahr/)).toBeInTheDocument()
  })
})

describe('TaxConfiguration - Grundfreibetrag of the current tax year', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockUseSimulation.grundfreibetragAktiv = true
    mockUseSimulation.grundfreibetragManuell = false
    mockUseSimulation.grundfreibetragBetrag = GERMAN_TAX_CONSTANTS.GRUNDFREIBETRAG_INDIVIDUAL
  })

  it('labels the official value with the current tax year, not with 2024', async () => {
    render(
      <SimulationProvider>
        <TaxConfiguration planningMode="individual" />
      </SimulationProvider>,
    )

    await expandGrundfreibetragSection()

    const officialValue = getGrundfreibetragForYear(LATEST_TAX_YEAR).toLocaleString()
    expect(screen.getByText(new RegExp(`Aktueller Grundfreibetrag ${LATEST_TAX_YEAR}: €${officialValue}`))).toBeInTheDocument()
    expect(screen.queryByText(/Aktueller Grundfreibetrag 2024/)).not.toBeInTheDocument()
  })

  it('hides the manual input in the official mode', async () => {
    render(
      <SimulationProvider>
        <TaxConfiguration planningMode="individual" />
      </SimulationProvider>,
    )

    await expandGrundfreibetragSection()

    expect(screen.queryByLabelText(/Grundfreibetrag pro Jahr/)).not.toBeInTheDocument()
  })

  it('shows the manual input in the manual mode', async () => {
    mockUseSimulation.grundfreibetragManuell = true

    render(
      <SimulationProvider>
        <TaxConfiguration planningMode="individual" />
      </SimulationProvider>,
    )

    await expandGrundfreibetragSection()

    expect(screen.getByLabelText(/Grundfreibetrag pro Jahr/)).toBeInTheDocument()
  })

  it('switches to the manual mode with the switch', async () => {
    render(
      <SimulationProvider>
        <TaxConfiguration planningMode="individual" />
      </SimulationProvider>,
    )

    await expandGrundfreibetragSection()
    fireEvent.click(screen.getByRole('switch', { name: /Offizieller Wert je Steuerjahr/i }))

    expect(mockUseSimulation.setGrundfreibetragManuell).toHaveBeenCalledWith(true)
  })

  it('keeps an amount of the user when it switches to the manual mode', async () => {
    mockUseSimulation.grundfreibetragBetrag = 15000

    render(
      <SimulationProvider>
        <TaxConfiguration planningMode="individual" />
      </SimulationProvider>,
    )

    await expandGrundfreibetragSection()
    fireEvent.click(screen.getByRole('switch', { name: /Offizieller Wert je Steuerjahr/i }))

    expect(mockUseSimulation.setGrundfreibetragManuell).toHaveBeenCalledWith(true)
    expect(mockUseSimulation.setGrundfreibetragBetrag).not.toHaveBeenCalled()
  })

  it('replaces a standard amount with the recommended value when it switches to the manual mode', async () => {
    mockUseSimulation.grundfreibetragBetrag = 11604

    render(
      <SimulationProvider>
        <TaxConfiguration planningMode="couple" />
      </SimulationProvider>,
    )

    await expandGrundfreibetragSection()
    fireEvent.click(screen.getByRole('switch', { name: /Offizieller Wert je Steuerjahr/i }))

    expect(mockUseSimulation.setGrundfreibetragBetrag).toHaveBeenCalledWith(getGrundfreibetragForPlanningMode('couple'))
  })

  it('does not rewrite the stored amount in the official mode when the planning mode changes', () => {
    mockUseSimulation.grundfreibetragBetrag = 11604

    render(
      <SimulationProvider>
        <TaxConfiguration planningMode="couple" />
      </SimulationProvider>,
    )

    expect(mockUseSimulation.setGrundfreibetragBetrag).not.toHaveBeenCalled()
  })

  it('rewrites a standard amount in the manual mode when the planning mode changes', () => {
    mockUseSimulation.grundfreibetragManuell = true
    mockUseSimulation.grundfreibetragBetrag = 11604

    render(
      <SimulationProvider>
        <TaxConfiguration planningMode="couple" />
      </SimulationProvider>,
    )

    expect(mockUseSimulation.setGrundfreibetragBetrag).toHaveBeenCalledWith(getGrundfreibetragForPlanningMode('couple'))
  })

  it('keeps an amount of the user when it activates the Grundfreibetrag', async () => {
    mockUseSimulation.grundfreibetragAktiv = false
    mockUseSimulation.grundfreibetragManuell = true
    mockUseSimulation.grundfreibetragBetrag = 15000

    render(
      <SimulationProvider>
        <TaxConfiguration planningMode="individual" />
      </SimulationProvider>,
    )

    await expandGrundfreibetragSection()
    fireEvent.click(screen.getByRole('switch', { name: /Grundfreibetrag berücksichtigen/i }))

    expect(mockUseSimulation.setGrundfreibetragAktiv).toHaveBeenCalledWith(true)
    expect(mockUseSimulation.setGrundfreibetragBetrag).not.toHaveBeenCalled()
  })

  it('renders hide buttons for tax cards and hides a card when clicked', () => {
    localStorage.clear()

    render(
      <DashboardPreferencesProvider>
        <SimulationProvider>
          <TaxConfiguration />
        </SimulationProvider>
      </DashboardPreferencesProvider>,
    )

    expect(screen.getByText('🏠 Grundfreibetrag-Konfiguration')).toBeInTheDocument()

    const hideButton = screen.getByRole('button', { name: 'Grundfreibetrag-Konfiguration ausblenden' })
    fireEvent.click(hideButton)

    expect(screen.queryByText('🏠 Grundfreibetrag-Konfiguration')).not.toBeInTheDocument()
    const stored = JSON.parse(localStorage.getItem('dashboard-preferences') || '{}')
    expect(stored.hiddenCards).toContainEqual({
      id: 'tax-grundfreibetrag',
      title: 'Grundfreibetrag-Konfiguration',
    })
  })
})
