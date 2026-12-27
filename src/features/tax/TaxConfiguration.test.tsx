/// <reference types="@testing-library/jest-dom" />
import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import type { ReactElement } from 'react'
import TaxConfiguration from './TaxConfiguration'
import { GERMAN_TAX_CONSTANTS } from '@domain/steuer'
import { SimulationStoreContext, createInitialState, createSimulationStore } from '~/state'
import { createDefaultConfiguration } from '~/contexts/helpers/default-config'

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
  grundfreibetragBetrag: GERMAN_TAX_CONSTANTS.GRUNDFREIBETRAG_INDIVIDUAL,
  setGrundfreibetragBetrag: vi.fn(),
  freistellungsauftragAccounts: [],
  setFreistellungsauftragAccounts: vi.fn(),
}

vi.mock('~/contexts/useSimulation', () => ({
  useSimulation: () => mockUseSimulation,
}))

// Mock BasiszinsConfiguration to avoid complex dependencies
vi.mock('./BasiszinsConfiguration', () => ({
  default: () => <div data-testid="basiszins-configuration">BasiszinsConfiguration</div>,
}))

const renderWithStore = (ui: ReactElement) => {
  const defaultConfig = createDefaultConfiguration()
  const store = createSimulationStore(
    createInitialState({ initialConfig: defaultConfig, extendedInitialConfig: defaultConfig, defaultConfig }),
  )
  return render(<SimulationStoreContext.Provider value={store}>{ui}</SimulationStoreContext.Provider>)
}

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
    vi.mocked(mockUseSimulation).grundfreibetragBetrag = GERMAN_TAX_CONSTANTS.GRUNDFREIBETRAG_INDIVIDUAL
  })
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('displays individual planning mode values correctly', async () => {
    renderWithStore(<TaxConfiguration planningMode="individual" />)

    await expandGrundfreibetragSection()

    // Should show individual-specific values - look for them in the context where they appear
    expect(screen.getByText(/Reset \(Einzelpersonen\)/)).toBeInTheDocument()
    expect(screen.getByText(/Empfohlener Wert für.*Einzelpersonen.*11,604/)).toBeInTheDocument()
  })

  it('displays couple planning mode values correctly', async () => {
    renderWithStore(<TaxConfiguration planningMode="couple" />)

    await expandGrundfreibetragSection()

    // Should show couple-specific values - look for them in the context where they appear
    expect(screen.getByText(/Reset \(Paare\)/)).toBeInTheDocument()
    expect(screen.getByText(/Empfohlener Wert für.*Paare.*23,208/)).toBeInTheDocument()
  })

  it('sets correct Grundfreibetrag when activating for individual', async () => {
    // Reset the mock state to simulate the switch being off initially
    vi.mocked(mockUseSimulation).grundfreibetragAktiv = false

    renderWithStore(<TaxConfiguration planningMode="individual" />)

    await expandGrundfreibetragSection()

    // Click on the Grundfreibetrag switch using its ID
    const grundfreibetragSwitch = screen.getByRole('switch', { name: /Grundfreibetrag berücksichtigen/i })
    fireEvent.click(grundfreibetragSwitch)

    // Should set to individual value
    expect(mockUseSimulation.setGrundfreibetragBetrag).toHaveBeenCalledWith(
      GERMAN_TAX_CONSTANTS.GRUNDFREIBETRAG_INDIVIDUAL,
    )
  })

  it('sets correct Grundfreibetrag when activating for couple', async () => {
    // Reset the mock state to simulate the switch being off initially
    vi.mocked(mockUseSimulation).grundfreibetragAktiv = false

    renderWithStore(<TaxConfiguration planningMode="couple" />)

    await expandGrundfreibetragSection()

    // Click on the Grundfreibetrag switch using its ID
    const grundfreibetragSwitch = screen.getByRole('switch', { name: /Grundfreibetrag berücksichtigen/i })
    fireEvent.click(grundfreibetragSwitch)

    // Should set to couple value
    expect(mockUseSimulation.setGrundfreibetragBetrag).toHaveBeenCalledWith(GERMAN_TAX_CONSTANTS.GRUNDFREIBETRAG_COUPLE)
  })

  it('shows correct reset button text for individual', async () => {
    renderWithStore(<TaxConfiguration planningMode="individual" />)

    await expandGrundfreibetragSection()

    // Should show "Reset (Einzelpersonen)" button
    expect(screen.getByText(/Reset \(Einzelpersonen\)/)).toBeInTheDocument()
  })

  it('shows correct reset button text for couple', async () => {
    renderWithStore(<TaxConfiguration planningMode="couple" />)

    await expandGrundfreibetragSection()

    // Should show "Reset (Paare)" button
    expect(screen.getByText(/Reset \(Paare\)/)).toBeInTheDocument()
  })

  it('resets to correct value when reset button is clicked for individual', async () => {
    renderWithStore(<TaxConfiguration planningMode="individual" />)

    await expandGrundfreibetragSection()

    // Click reset button
    const resetButton = screen.getByText(/Reset \(/)
    fireEvent.click(resetButton)

    // Should reset to individual value (11604)
    expect(mockUseSimulation.setGrundfreibetragBetrag).toHaveBeenCalledWith(11604)
    expect(mockUseSimulation.performSimulation).toHaveBeenCalled()
  })

  it('resets to correct value when reset button is clicked for couple', async () => {
    renderWithStore(<TaxConfiguration planningMode="couple" />)

    await expandGrundfreibetragSection()

    // Click reset button
    const resetButton = screen.getByText(/Reset \(/)
    fireEvent.click(resetButton)

    // Should reset to couple value (23208)
    expect(mockUseSimulation.setGrundfreibetragBetrag).toHaveBeenCalledWith(23208)
    expect(mockUseSimulation.performSimulation).toHaveBeenCalled()
  })

  it('defaults to individual planning mode when no prop is provided', async () => {
    renderWithStore(<TaxConfiguration />)

    await expandGrundfreibetragSection()

    // Should default to individual values - look for text in the reset button
    expect(screen.getByText(/Reset \(Einzelpersonen\)/)).toBeInTheDocument()
    expect(screen.getByText(/11,604/)).toBeInTheDocument()
  })

  it('displays planning mode explanation text', async () => {
    // Ensure Grundfreibetrag is activated for this test so the explanation text is visible
    vi.mocked(mockUseSimulation).grundfreibetragAktiv = true

    renderWithStore(<TaxConfiguration planningMode="couple" />)

    await expandGrundfreibetragSection()

    // Should show explanation about automatic planning mode setting
    expect(screen.getByText(/Der Grundfreibetrag wird automatisch basierend auf dem Planungsmodus/)).toBeInTheDocument()
  })
})
