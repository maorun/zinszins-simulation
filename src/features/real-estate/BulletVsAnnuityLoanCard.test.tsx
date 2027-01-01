import type { ReactElement } from 'react'
import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { HideableSection } from '~/components/ui/hideable-section'
import { DashboardPreferencesProvider } from '~/contexts/DashboardPreferencesProvider'
import { BulletVsAnnuityLoanCard } from './BulletVsAnnuityLoanCard'

function renderWithProvider(ui: ReactElement) {
  return render(<DashboardPreferencesProvider>{ui}</DashboardPreferencesProvider>)
}

describe('BulletVsAnnuityLoanCard', () => {
  it('renders annuity vs bullet+ETF comparison results', () => {
    renderWithProvider(<BulletVsAnnuityLoanCard />)

    fireEvent.click(screen.getByRole('button', { name: /Annuitätendarlehen vs\. Endfälliges Darlehen/i }))
    expect(screen.getByText(/Annuitätendarlehen \(Restschuld\)/i)).toBeInTheDocument()
    expect(screen.getByText(/Endfällig \+ ETF \(Netto nach Steuer\)/i)).toBeInTheDocument()
  })

  it('supports hiding inside HideableSection without duplicate hide buttons', () => {
    renderWithProvider(
      <HideableSection id="real-estate-bullet-vs-annuity" title="Annuitätendarlehen vs. Endfälliges Darlehen + ETF">
        <BulletVsAnnuityLoanCard />
      </HideableSection>,
    )

    const hideButtons = screen.getAllByRole('button', { name: /ausblenden/i })
    expect(hideButtons).toHaveLength(1)

    fireEvent.click(hideButtons[0])
    expect(screen.queryByText(/Annuitätendarlehen vs\. Endfälliges Darlehen/i)).not.toBeInTheDocument()
  })
})
