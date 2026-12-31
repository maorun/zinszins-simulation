import type { ReactElement } from 'react'
import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { HideableSection } from '~/components/ui/hideable-section'
import { DashboardPreferencesProvider } from '~/contexts/DashboardPreferencesProvider'
import { CareGradeGapCard } from './CareGradeGapCard'

function renderWithProvider(ui: ReactElement) {
  return render(<DashboardPreferencesProvider>{ui}</DashboardPreferencesProvider>)
}

describe('CareGradeGapCard', () => {
  it('renders Pflegegrad 1-5 table and updates required withdrawal on grade click', () => {
    renderWithProvider(<CareGradeGapCard />)

    fireEvent.click(screen.getByRole('button', { name: /Pflegegrad 1–5 Pflegelücken-Rechner/i }))

    expect(screen.getByText('Erforderliche Depot-Entnahme')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Pflegegrad 5' }))
    expect(screen.getByText(/Pflegekasse \(PG 5\)/i)).toBeInTheDocument()
  })

  it('supports hiding inside HideableSection without duplicate hide buttons', () => {
    renderWithProvider(
      <HideableSection id="insurance-care-grade-gap" title="Pflegegrad 1–5 Pflegelücken-Rechner">
        <CareGradeGapCard />
      </HideableSection>,
    )

    const hideButtons = screen.getAllByRole('button', { name: /ausblenden/i })
    expect(hideButtons).toHaveLength(1)

    fireEvent.click(hideButtons[0])
    expect(screen.queryByText(/Pflegegrad 1–5 Pflegelücken-Rechner/i)).not.toBeInTheDocument()
  })
})
