import type { ReactElement } from 'react'
import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { HideableSection } from '~/components/ui/hideable-section'
import { DashboardPreferencesProvider } from '~/contexts/DashboardPreferencesProvider'
import { RiesterClawbackCard } from './RiesterClawbackCard'

function renderWithProvider(ui: ReactElement) {
  return render(<DashboardPreferencesProvider>{ui}</DashboardPreferencesProvider>)
}

describe('RiesterClawbackCard', () => {
  it('renders header and expands to show clawback breakdown', () => {
    renderWithProvider(<RiesterClawbackCard />)
    fireEvent.click(screen.getByText('Riester-Kündigung & Rückforderung (§ 93 EStG)'))

    expect(screen.getByText('7.000,00 €')).toBeInTheDocument()
    expect(screen.getByText('18.225,00 €')).toBeInTheDocument()
  })

  it('recalculates net payout when Zulagen input changes', () => {
    renderWithProvider(<RiesterClawbackCard />)
    fireEvent.click(screen.getByText('Riester-Kündigung & Rückforderung (§ 93 EStG)'))

    const zulagenInput = screen.getByLabelText('Erhaltene Zulagen (€)')
    fireEvent.change(zulagenInput, { target: { value: '2000' } })

    expect(screen.getByText('4.500,00 €')).toBeInTheDocument()
  })

  it('supports hiding inside HideableSection without duplicate hide buttons', () => {
    renderWithProvider(
      <HideableSection id="pension-riester-clawback" title="Riester-Kündigung & Rückforderung (§ 93 EStG)">
        <RiesterClawbackCard />
      </HideableSection>,
    )

    const hideButtons = screen.getAllByRole('button', { name: /ausblenden/i })
    expect(hideButtons).toHaveLength(1)

    fireEvent.click(hideButtons[0])
    expect(screen.queryByText('Riester-Kündigung & Rückforderung (§ 93 EStG)')).not.toBeInTheDocument()
  })
})
