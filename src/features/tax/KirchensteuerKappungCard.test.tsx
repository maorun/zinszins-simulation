import type { ReactElement } from 'react'
import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { HideableSection } from '~/components/ui/hideable-section'
import { DashboardPreferencesProvider } from '~/contexts/DashboardPreferencesProvider'
import { KirchensteuerKappungCard } from './KirchensteuerKappungCard'

function renderWithProvider(ui: ReactElement) {
  return render(<DashboardPreferencesProvider>{ui}</DashboardPreferencesProvider>)
}

describe('KirchensteuerKappungCard', () => {
  it('renders Kirchensteuer Kappung results and switches between federal states', () => {
    renderWithProvider(<KirchensteuerKappungCard />)

    fireEvent.click(screen.getByRole('button', { name: /Kirchensteuer-Kappung nach Bundesland/i }))
    expect(screen.getByText(/Ungekappte Kirchensteuer/i)).toBeInTheDocument()
    expect(screen.getByText(/Ersparnis durch Kappung/i)).toBeInTheDocument()

    const bayernRadio = screen.getByRole('radio', { name: /Bayern/i })
    fireEvent.click(bayernRadio)
    expect(bayernRadio).toBeChecked()
    expect(screen.getByText('Unbegrenzt')).toBeInTheDocument()
  })

  it('supports hiding inside HideableSection without duplicate hide buttons', () => {
    renderWithProvider(
      <HideableSection id="tax-kirchensteuer-kappung" title="Kirchensteuer-Kappung nach Bundesland">
        <KirchensteuerKappungCard />
      </HideableSection>,
    )

    const hideButtons = screen.getAllByRole('button', { name: /ausblenden/i })
    expect(hideButtons).toHaveLength(1)

    fireEvent.click(hideButtons[0])
    expect(screen.queryByText(/Kirchensteuer-Kappung nach Bundesland/i)).not.toBeInTheDocument()
  })
})
