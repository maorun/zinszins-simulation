import type { ReactElement } from 'react'
import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { HideableSection } from '~/components/ui/hideable-section'
import { DashboardPreferencesProvider } from '~/contexts/DashboardPreferencesProvider'
import { StiftungDeductionCard } from './StiftungDeductionCard'

function renderWithProvider(ui: ReactElement) {
  return render(<DashboardPreferencesProvider>{ui}</DashboardPreferencesProvider>)
}

describe('StiftungDeductionCard', () => {
  it('renders 10-year endowment deduction results and updates filing status', () => {
    renderWithProvider(<StiftungDeductionCard />)

    fireEvent.click(screen.getByRole('button', { name: /Stiftungs-Vermögensstock-Planer/i }))
    expect(screen.getByText(/Abzugsfähiges Kapital/i)).toBeInTheDocument()
    expect(screen.getByText(/^Steuerersparnis \(/i)).toBeInTheDocument()

    const marriedRadio = screen.getByRole('radio', { name: /Zusammenveranlagung/i })
    fireEvent.click(marriedRadio)
    expect(marriedRadio).toBeChecked()
  })

  it('supports hiding inside HideableSection without duplicate hide buttons', () => {
    renderWithProvider(
      <HideableSection id="tax-stiftung-deduction" title="Stiftungs-Vermögensstock-Planer">
        <StiftungDeductionCard />
      </HideableSection>,
    )

    const hideButtons = screen.getAllByRole('button', { name: /ausblenden/i })
    expect(hideButtons).toHaveLength(1)

    fireEvent.click(hideButtons[0])
    expect(screen.queryByText(/Stiftungs-Vermögensstock-Planer/i)).not.toBeInTheDocument()
  })
})
