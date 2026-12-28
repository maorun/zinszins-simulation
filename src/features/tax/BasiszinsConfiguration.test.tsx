/// <reference types="@testing-library/jest-dom" />
import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import BasiszinsConfiguration from './BasiszinsConfiguration'
import type { BasiszinsConfiguration as BasiszinsConfigType } from '~/infrastructure/api/bundesbank-api'

const mockSetBasiszinsConfiguration = vi.fn()
const mockPerformSimulation = vi.fn()

const sampleBasiszinsConfig: BasiszinsConfigType = {
  2023: { year: 2023, rate: 0.0255, source: 'api', lastUpdated: '2025-01-10T00:00:00.000Z' },
  2024: { year: 2024, rate: 0.0229, source: 'fallback', lastUpdated: '2025-01-10T00:00:00.000Z' },
  2025: { year: 2025, rate: 0.03, source: 'manual', lastUpdated: '2025-01-10T00:00:00.000Z' },
}

vi.mock('~/state', async importOriginal => {
  const actual = await importOriginal<typeof import('~/state')>()
  return {
    ...actual,
    useTaxConfig: () => ({
      basiszinsConfiguration: sampleBasiszinsConfig,
    }),
    useSimulationSetters: () => ({
      setBasiszinsConfiguration: mockSetBasiszinsConfiguration,
    }),
    usePerformSimulation: () => mockPerformSimulation,
  }
})

describe('BasiszinsConfiguration', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('displays the source badge for api, fallback, and manual entries in the rates table', () => {
    render(<BasiszinsConfiguration />)

    // Expand the collapsible card
    fireEvent.click(screen.getByText('📈 Basiszins-Konfiguration (Deutsche Bundesbank)'))

    // Verify table header shows Quelle column
    expect(screen.getByText('Quelle')).toBeInTheDocument()

    // Verify all three source badges are rendered with clear labels and tooltips
    const apiBadge = screen.getByText('🏛️ Bundesbank-API')
    expect(apiBadge).toBeInTheDocument()
    expect(apiBadge).toHaveAttribute('data-source', 'api')
    expect(apiBadge).toHaveAttribute('title', 'Automatisch über die Deutsche Bundesbank SDMX-API abgerufen')

    const fallbackBadge = screen.getByText('📋 Offizielle Tabelle')
    expect(fallbackBadge).toBeInTheDocument()
    expect(fallbackBadge).toHaveAttribute('data-source', 'fallback')
    expect(fallbackBadge).toHaveAttribute('title', 'Lokale offizielle BMF-Basiszins-Tabelle (Fallback)')

    const manualBadge = screen.getByText('✏️ Manuell')
    expect(manualBadge).toBeInTheDocument()
    expect(manualBadge).toHaveAttribute('data-source', 'manual')
    expect(manualBadge).toHaveAttribute('title', 'Manuell vom Benutzer eingetragen')
  })
})
