import type { ReactElement } from 'react'
import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { HideableSection } from '~/components/ui/hideable-section'
import { DashboardPreferencesProvider } from '~/contexts/DashboardPreferencesProvider'
import { ForeignWithholdingDragCard } from './ForeignWithholdingDragCard'

function renderWithProvider(ui: ReactElement) {
  return render(<DashboardPreferencesProvider>{ui}</DashboardPreferencesProvider>)
}

describe('ForeignWithholdingDragCard', () => {
  it('renders withholding tax credit and updates country preset', () => {
    renderWithProvider(<ForeignWithholdingDragCard />)

    fireEvent.click(screen.getByRole('button', { name: /Ausländische Quellensteuer/i }))
    expect(screen.getByText(/Anrechenbare Quellensteuer/i)).toBeInTheDocument()
    expect(screen.getByText(/Netto-Dividende/i)).toBeInTheDocument()

    const usaRadio = screen.getByRole('radio', { name: /USA \(15 %\)/i })
    fireEvent.click(usaRadio)
    expect(usaRadio).toBeChecked()
  })

  it('supports hiding inside HideableSection without duplicate hide buttons', () => {
    renderWithProvider(
      <HideableSection id="tax-foreign-withholding-drag" title="Ausländische Quellensteuer">
        <ForeignWithholdingDragCard />
      </HideableSection>,
    )

    const hideButtons = screen.getAllByRole('button', { name: /ausblenden/i })
    expect(hideButtons).toHaveLength(1)

    fireEvent.click(hideButtons[0])
    expect(screen.queryByText(/Ausländische Quellensteuer/i)).not.toBeInTheDocument()
  })
})
