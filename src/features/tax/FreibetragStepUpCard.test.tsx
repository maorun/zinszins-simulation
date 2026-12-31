import type { ReactElement } from 'react'
import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { HideableSection } from '~/components/ui/hideable-section'
import { DashboardPreferencesProvider } from '~/contexts/DashboardPreferencesProvider'
import { FreibetragStepUpCard } from './FreibetragStepUpCard'

function renderWithProvider(ui: ReactElement) {
  return render(<DashboardPreferencesProvider>{ui}</DashboardPreferencesProvider>)
}

describe('FreibetragStepUpCard', () => {
  it('renders year-end step-up calculator and updates on input change', () => {
    renderWithProvider(<FreibetragStepUpCard />)

    const header = screen.getByRole('button', { name: /Jahresend-Sparer-Pauschbetrag-Optimierer/i })
    fireEvent.click(header)

    expect(screen.getByText(/Ungenutzter Freibetrag/i)).toBeInTheDocument()
    expect(screen.getByText(/ETF-Verkaufsbetrag vor 31.12./i)).toBeInTheDocument()

    const usedInput = screen.getByLabelText(/Bereits genutzter Freibetrag/i)
    fireEvent.change(usedInput, { target: { value: '300' } })
    expect(screen.getByText(/700,00/)).toBeInTheDocument()
  })

  it('supports hiding inside HideableSection without duplicate hide buttons', () => {
    renderWithProvider(
      <HideableSection id="tax-freibetrag-step-up" title="Jahresend-Sparer-Pauschbetrag-Optimierer">
        <FreibetragStepUpCard />
      </HideableSection>,
    )

    const hideButtons = screen.getAllByRole('button', { name: /ausblenden/i })
    expect(hideButtons).toHaveLength(1)

    fireEvent.click(hideButtons[0])
    expect(screen.queryByText(/Jahresend-Sparer-Pauschbetrag-Optimierer/i)).not.toBeInTheDocument()
  })
})
