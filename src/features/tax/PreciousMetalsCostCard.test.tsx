import type { ReactElement } from 'react'
import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { HideableSection } from '~/components/ui/hideable-section'
import { DashboardPreferencesProvider } from '~/contexts/DashboardPreferencesProvider'
import { PreciousMetalsCostCard } from './PreciousMetalsCostCard'

function renderWithProvider(ui: ReactElement) {
  return render(<DashboardPreferencesProvider>{ui}</DashboardPreferencesProvider>)
}

describe('PreciousMetalsCostCard', () => {
  it('renders cost drag and updates between gold and silver', () => {
    renderWithProvider(<PreciousMetalsCostCard />)

    fireEvent.click(screen.getByRole('button', { name: /Edelmetall-Kostenrechner/i }))
    expect(screen.getByText(/MwSt & Spread-Abzug/i)).toBeInTheDocument()
    expect(screen.getByText(/Lagerkosten gesamt/i)).toBeInTheDocument()

    fireEvent.click(screen.getByText(/Physisches Silber/i))
    expect(screen.getByRole('radio', { name: /Physisches Silber/i })).toBeChecked()
  })

  it('supports hiding inside HideableSection without duplicate hide buttons', () => {
    renderWithProvider(
      <HideableSection id="tax-precious-metals-cost" title="Edelmetall-Kostenrechner">
        <PreciousMetalsCostCard />
      </HideableSection>,
    )

    const hideButtons = screen.getAllByRole('button', { name: /ausblenden/i })
    expect(hideButtons).toHaveLength(1)

    fireEvent.click(hideButtons[0])
    expect(screen.queryByText(/Edelmetall-Kostenrechner/i)).not.toBeInTheDocument()
  })
})
