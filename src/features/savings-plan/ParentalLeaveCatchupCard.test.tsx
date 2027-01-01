import type { ReactElement } from 'react'
import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { HideableSection } from '~/components/ui/hideable-section'
import { DashboardPreferencesProvider } from '~/contexts/DashboardPreferencesProvider'
import { ParentalLeaveCatchupCard } from './ParentalLeaveCatchupCard'

function renderWithProvider(ui: ReactElement) {
  return render(<DashboardPreferencesProvider>{ui}</DashboardPreferencesProvider>)
}

describe('ParentalLeaveCatchupCard', () => {
  it('renders shortfall and catch-up rate and updates on pause duration change', () => {
    renderWithProvider(<ParentalLeaveCatchupCard />)

    fireEvent.click(screen.getByRole('button', { name: /Elternzeit-Sparpause/i }))
    expect(screen.getByText('Kapitallücke durch Pause')).toBeInTheDocument()
    expect(screen.getByText('Aufhol-Sparrate danach')).toBeInTheDocument()

    const pauseInput = screen.getByLabelText(/Elternzeit-Pause/i)
    fireEvent.change(pauseInput, { target: { value: '24' } })
    expect(pauseInput).toHaveValue(24)
  })

  it('supports hiding inside HideableSection without duplicate hide buttons', () => {
    renderWithProvider(
      <HideableSection id="savings-parental-leave-catchup" title="Elternzeit-Sparpause & Aufholrechner">
        <ParentalLeaveCatchupCard />
      </HideableSection>,
    )

    const hideButtons = screen.getAllByRole('button', { name: /ausblenden/i })
    expect(hideButtons).toHaveLength(1)

    fireEvent.click(hideButtons[0])
    expect(screen.queryByText(/Elternzeit-Sparpause/i)).not.toBeInTheDocument()
  })
})
