import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, it, expect } from 'vitest'
import { SparenView } from './SparenView'
import { SimulationProvider } from '../../contexts/SimulationContext'
import { NavigationProvider } from '../../contexts/NavigationContext'
import { DashboardPreferencesProvider } from '../../contexts/DashboardPreferencesProvider'
import React from 'react'

function renderWithProviders(ui: React.ReactElement) {
  return render(
    <DashboardPreferencesProvider>
      <SimulationProvider>
        <NavigationProvider>{ui}</NavigationProvider>
      </SimulationProvider>
    </DashboardPreferencesProvider>,
  )
}

describe('SparenView', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('renders simulation parameters section', () => {
    renderWithProviders(<SparenView />)

    expect(screen.getByText(/Konfiguration/i)).toBeInTheDocument()
  })

  it('renders savings plan component', () => {
    renderWithProviders(<SparenView />)

    expect(screen.getByText(/Rendite-Konfiguration/i)).toBeInTheDocument()
  })

  it('hides only Sparpläne erstellen without hiding Rendite-Konfiguration', () => {
    renderWithProviders(<SparenView />)

    const savingsPlansHeading = screen.getByText(/Sparpläne erstellen/i)
    const headerRow = savingsPlansHeading.closest('div[class*="justify-between w-full"]')
    const hideButton = headerRow?.querySelector('button[aria-label="Bereich ausblenden"]')

    expect(hideButton).toBeTruthy()
    fireEvent.click(hideButton!)

    expect(screen.queryByText(/Sparpläne erstellen/i)).not.toBeInTheDocument()
    expect(screen.getByText(/Rendite-Konfiguration \(Sparphase\)/i)).toBeInTheDocument()
  })
})
