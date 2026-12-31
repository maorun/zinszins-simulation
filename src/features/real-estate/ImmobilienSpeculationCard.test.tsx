import type { ReactElement } from 'react'
import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { HideableSection } from '~/components/ui/hideable-section'
import { DashboardPreferencesProvider } from '~/contexts/DashboardPreferencesProvider'
import { ImmobilienSpeculationCard } from './ImmobilienSpeculationCard'

function renderWithProvider(ui: ReactElement) {
  return render(<DashboardPreferencesProvider>{ui}</DashboardPreferencesProvider>)
}

describe('ImmobilienSpeculationCard', () => {
  it('renders header and expands to show speculation tax and AfA recapture', () => {
    renderWithProvider(<ImmobilienSpeculationCard />)
    fireEvent.click(screen.getByText('10-Jahres-Spekulationsfrist (§ 23 EStG)'))

    expect(screen.getByText(/Innerhalb der 10-Jahres-Frist/)).toBeInTheDocument()
    expect(screen.getByText('Spekulationssteuer bei Sofortverkauf')).toBeInTheDocument()
  })

  it('shows tax-free sale when holdingYears is changed to 10', () => {
    renderWithProvider(<ImmobilienSpeculationCard />)
    fireEvent.click(screen.getByText('10-Jahres-Spekulationsfrist (§ 23 EStG)'))

    const yearsInput = screen.getByLabelText('Haltedauer (Jahre)')
    fireEvent.change(yearsInput, { target: { value: '10' } })

    expect(screen.getByText(/Ab 10 Jahren Haltedauer: Verkauf nach § 23 EStG vollständig steuerfrei/)).toBeInTheDocument()
    expect(screen.getAllByText('0,00 €')).toHaveLength(2)
  })

  it('supports hiding inside HideableSection without duplicate hide buttons', () => {
    renderWithProvider(
      <HideableSection id="immobilien-speculation" title="10-Jahres-Spekulationsfrist (§ 23 EStG)">
        <ImmobilienSpeculationCard />
      </HideableSection>,
    )

    const hideButtons = screen.getAllByRole('button', { name: /ausblenden/i })
    expect(hideButtons).toHaveLength(1)

    fireEvent.click(hideButtons[0])
    expect(screen.queryByText('10-Jahres-Spekulationsfrist (§ 23 EStG)')).not.toBeInTheDocument()
  })
})
