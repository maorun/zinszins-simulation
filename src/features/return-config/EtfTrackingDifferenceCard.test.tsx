import type { ReactElement } from 'react'
import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { HideableSection } from '~/components/ui/hideable-section'
import { DashboardPreferencesProvider } from '~/contexts/DashboardPreferencesProvider'
import { EtfTrackingDifferenceCard } from './EtfTrackingDifferenceCard'

function renderWithProvider(ui: ReactElement) {
  return render(<DashboardPreferencesProvider>{ui}</DashboardPreferencesProvider>)
}

describe('EtfTrackingDifferenceCard', () => {
  it('renders header and expands to show TER vs TD net wealth', () => {
    renderWithProvider(<EtfTrackingDifferenceCard />)
    fireEvent.click(screen.getByText('ETF-Replikation & Tracking-Difference'))

    expect(screen.getByText('Netto-Endkapital (TER-Modell)')).toBeInTheDocument()
    expect(screen.getByText('Netto-Endkapital (TD-Modell)')).toBeInTheDocument()
    expect(screen.getByText('Vorteil durch Tracking Difference')).toBeInTheDocument()
  })

  it('switches to disadvantage when positive tracking difference exceeds TER', () => {
    renderWithProvider(<EtfTrackingDifferenceCard />)
    fireEvent.click(screen.getByText('ETF-Replikation & Tracking-Difference'))

    const tdInput = screen.getByLabelText('Tracking Difference (% p.a.)')
    fireEvent.change(tdInput, { target: { value: '0.5' } })

    expect(screen.getByText('Nachteil durch Tracking Difference')).toBeInTheDocument()
  })

  it('supports hiding inside HideableSection without duplicate hide buttons', () => {
    renderWithProvider(
      <HideableSection id="etf-tracking-difference" title="ETF-Replikation & Tracking-Difference">
        <EtfTrackingDifferenceCard />
      </HideableSection>,
    )

    const hideButtons = screen.getAllByRole('button', { name: /ausblenden/i })
    expect(hideButtons).toHaveLength(1)

    fireEvent.click(hideButtons[0])
    expect(screen.queryByText('ETF-Replikation & Tracking-Difference')).not.toBeInTheDocument()
  })
})
