import type { ReactElement } from 'react'
import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { HideableSection } from '~/components/ui/hideable-section'
import { DashboardPreferencesProvider } from '~/contexts/DashboardPreferencesProvider'
import { BafoegRepaymentCard } from './BafoegRepaymentCard'

function renderWithProvider(ui: ReactElement) {
  return render(<DashboardPreferencesProvider>{ui}</DashboardPreferencesProvider>)
}

describe('BafoegRepaymentCard', () => {
  it('renders discounted payoff amount and ETF comparison', () => {
    renderWithProvider(<BafoegRepaymentCard />)

    fireEvent.click(screen.getByRole('button', { name: /BAföG-Vorzeitige Rückzahlung/i }))
    expect(screen.getByText(/Einmal-Ablöse \(21\.0 % Nachlass\)/i)).toBeInTheDocument()
    expect(screen.getByText(/Sofort ablösen \+ Raten in ETF/i)).toBeInTheDocument()
  })

  it('supports hiding inside HideableSection without duplicate hide buttons', () => {
    renderWithProvider(
      <HideableSection id="comparison-bafoeg-repayment" title="BAföG-Vorzeitige Rückzahlung vs. ETF">
        <BafoegRepaymentCard />
      </HideableSection>,
    )

    const hideButtons = screen.getAllByRole('button', { name: /ausblenden/i })
    expect(hideButtons).toHaveLength(1)

    fireEvent.click(hideButtons[0])
    expect(screen.queryByText(/BAföG-Vorzeitige Rückzahlung/i)).not.toBeInTheDocument()
  })
})
