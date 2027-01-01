import type { ReactElement } from 'react'
import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { HideableSection } from '~/components/ui/hideable-section'
import { DashboardPreferencesProvider } from '~/contexts/DashboardPreferencesProvider'
import { EtfDistributionComparisonCard } from './EtfDistributionComparisonCard'

function renderWithProvider(ui: ReactElement) {
  return render(<DashboardPreferencesProvider>{ui}</DashboardPreferencesProvider>)
}

describe('EtfDistributionComparisonCard', () => {
  it('renders comparison table for accumulating and distributing ETFs', () => {
    renderWithProvider(<EtfDistributionComparisonCard />)

    fireEvent.click(screen.getByRole('button', { name: /Thesaurierend vs. Ausschüttend/i }))

    expect(screen.getByText(/Thesaurierend \(Vorabpauschale § 18 InvStG\)/i)).toBeInTheDocument()
    expect(screen.getByText(/Ausschüttend \(Wiederanlage\)/i)).toBeInTheDocument()
  })

  it('supports hiding inside HideableSection without duplicate hide buttons', () => {
    renderWithProvider(
      <HideableSection id="comparison-etf-distribution" title="Thesaurierend vs. Ausschüttend">
        <EtfDistributionComparisonCard />
      </HideableSection>,
    )

    const hideButtons = screen.getAllByRole('button', { name: /ausblenden/i })
    expect(hideButtons).toHaveLength(1)

    fireEvent.click(hideButtons[0])
    expect(screen.queryByText(/Thesaurierend vs. Ausschüttend/i)).not.toBeInTheDocument()
  })
})
