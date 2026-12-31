import type { ReactElement } from 'react'
import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { HideableSection } from '~/components/ui/hideable-section'
import { DashboardPreferencesProvider } from '~/contexts/DashboardPreferencesProvider'
import { PkvEntlastungCard } from './PkvEntlastungCard'

function renderWithProvider(ui: ReactElement) {
  return render(<DashboardPreferencesProvider>{ui}</DashboardPreferencesProvider>)
}

describe('PkvEntlastungCard', () => {
  it('renders header and expands to show PKV comparison results', () => {
    renderWithProvider(<PkvEntlastungCard />)

    fireEvent.click(screen.getByText('PKV Altersrückstellungen & Beitragsentlastung'))

    expect(screen.getByText('Netto-Eigenanteil (€/Monat)')).toBeInTheDocument()
    expect(screen.getByText('ETF-Kapital bei Rentenbeginn')).toBeInTheDocument()
  })

  it('recalculates when employee subsidy switch is toggled off', () => {
    renderWithProvider(<PkvEntlastungCard />)
    fireEvent.click(screen.getByText('PKV Altersrückstellungen & Beitragsentlastung'))

    const initialOutOfPocket = screen.getByText('64,30 €')
    expect(initialOutOfPocket).toBeInTheDocument()

    fireEvent.click(screen.getByRole('switch'))
    expect(screen.queryByText('64,30 €')).not.toBeInTheDocument()
  })

  it('supports hiding inside HideableSection without duplicate hide buttons', () => {
    renderWithProvider(
      <HideableSection id="insurance-pkv-entlastung" title="PKV Altersrückstellungen & Beitragsentlastung">
        <PkvEntlastungCard />
      </HideableSection>,
    )

    const hideButtons = screen.getAllByRole('button', { name: /ausblenden/i })
    expect(hideButtons).toHaveLength(1)

    fireEvent.click(hideButtons[0])
    expect(screen.queryByText('PKV Altersrückstellungen & Beitragsentlastung')).not.toBeInTheDocument()
  })
})
