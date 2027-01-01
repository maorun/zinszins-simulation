import type { ReactElement } from 'react'
import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { HideableSection } from '~/components/ui/hideable-section'
import { DashboardPreferencesProvider } from '~/contexts/DashboardPreferencesProvider'
import { RollingRetirementWindowsCard } from './RollingRetirementWindowsCard'

function renderWithProvider(ui: ReactElement) {
  return render(<DashboardPreferencesProvider>{ui}</DashboardPreferencesProvider>)
}

describe('RollingRetirementWindowsCard', () => {
  it('renders rolling window sensitivity table with worst, median, and best outcomes', () => {
    renderWithProvider(<RollingRetirementWindowsCard />)

    fireEvent.click(screen.getByRole('button', { name: /Historische Entnahme-Startjahre/i }))

    expect(screen.getByText(/Überlebensrate \(24 Fenster\)/i)).toBeInTheDocument()
    expect(screen.getByText(/Schlechtestes Startjahr/i)).toBeInTheDocument()
    expect(screen.getByText(/Bestes Startjahr/i)).toBeInTheDocument()
  })

  it('supports hiding inside HideableSection without duplicate hide buttons', () => {
    renderWithProvider(
      <HideableSection id="withdrawal-rolling-windows" title="Historische Entnahme-Startjahre">
        <RollingRetirementWindowsCard />
      </HideableSection>,
    )

    const hideButtons = screen.getAllByRole('button', { name: /ausblenden/i })
    expect(hideButtons).toHaveLength(1)

    fireEvent.click(hideButtons[0])
    expect(screen.queryByText(/Historische Entnahme-Startjahre/i)).not.toBeInTheDocument()
  })
})
