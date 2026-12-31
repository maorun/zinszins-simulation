import type { ReactElement } from 'react'
import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { HideableSection } from '~/components/ui/hideable-section'
import { DashboardPreferencesProvider } from '~/contexts/DashboardPreferencesProvider'
import { RiesterExitComparisonCard } from './RiesterExitComparisonCard'

function renderWithProvider(ui: ReactElement) {
  return render(<DashboardPreferencesProvider>{ui}</DashboardPreferencesProvider>)
}

describe('RiesterExitComparisonCard', () => {
  it('renders comparison table with all three Riester paths', () => {
    renderWithProvider(<RiesterExitComparisonCard />)

    fireEvent.click(screen.getByRole('button', { name: /Riester: Fortführen vs. Beitragsfrei vs. Kündigung/i }))

    expect(screen.getByText(/Vertrag fortführen/i)).toBeInTheDocument()
    expect(screen.getByText(/Beitragsfrei stellen \+ ETF/i)).toBeInTheDocument()
    expect(screen.getByText(/Kündigen \(§ 93 EStG\) \+ ETF/i)).toBeInTheDocument()
  })

  it('supports hiding via HideableSection without duplicate hide buttons', () => {
    renderWithProvider(
      <HideableSection id="comparison-riester-exit" title="Riester: Fortführen vs. Beitragsfrei vs. Kündigung">
        <RiesterExitComparisonCard />
      </HideableSection>,
    )

    const hideButtons = screen.getAllByRole('button', { name: /ausblenden/i })
    expect(hideButtons).toHaveLength(1)

    fireEvent.click(hideButtons[0])
    expect(screen.queryByText(/Riester: Fortführen vs. Beitragsfrei vs. Kündigung/i)).not.toBeInTheDocument()
  })
})
