import type { ReactElement } from 'react'
import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { HideableSection } from '~/components/ui/hideable-section'
import { DashboardPreferencesProvider } from '~/contexts/DashboardPreferencesProvider'
import { RebalancingBandComparisonCard } from './RebalancingBandComparisonCard'

function renderWithProvider(ui: ReactElement) {
  return render(<DashboardPreferencesProvider>{ui}</DashboardPreferencesProvider>)
}

describe('RebalancingBandComparisonCard', () => {
  it('renders calendar vs drift-band rebalancing table', () => {
    renderWithProvider(<RebalancingBandComparisonCard />)

    fireEvent.click(screen.getByRole('button', { name: /Toleranzband- vs\. Kalender-Rebalancing/i }))
    expect(screen.getByText(/Jährliches Rebalancing \(Kalender\)/i)).toBeInTheDocument()
    expect(screen.getByText(/Toleranzband-Rebalancing \(5%\/25%\)/i)).toBeInTheDocument()
  })

  it('supports hiding inside HideableSection without duplicate hide buttons', () => {
    renderWithProvider(
      <HideableSection id="comparison-rebalancing-band" title="Toleranzband- vs. Kalender-Rebalancing">
        <RebalancingBandComparisonCard />
      </HideableSection>,
    )

    const hideButtons = screen.getAllByRole('button', { name: /ausblenden/i })
    expect(hideButtons).toHaveLength(1)

    fireEvent.click(hideButtons[0])
    expect(screen.queryByText(/Toleranzband- vs\. Kalender-Rebalancing/i)).not.toBeInTheDocument()
  })
})
