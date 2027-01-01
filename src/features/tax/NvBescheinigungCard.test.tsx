import type { ReactElement } from 'react'
import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { HideableSection } from '~/components/ui/hideable-section'
import { DashboardPreferencesProvider } from '~/contexts/DashboardPreferencesProvider'
import { NvBescheinigungCard } from './NvBescheinigungCard'

function renderWithProvider(ui: ReactElement) {
  return render(<DashboardPreferencesProvider>{ui}</DashboardPreferencesProvider>)
}

describe('NvBescheinigungCard', () => {
  it('renders eligibility status and updates when pension income exceeds threshold', () => {
    renderWithProvider(<NvBescheinigungCard />)

    fireEvent.click(screen.getByRole('button', { name: /NV-Bescheinigung/i }))
    expect(screen.getByText('Berechtigt')).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText(/Steuerpfl\. Rente/i), { target: { value: '20000' } })
    expect(screen.getByText('Nicht berechtigt')).toBeInTheDocument()
  })

  it('supports hiding inside HideableSection without duplicate hide buttons', () => {
    renderWithProvider(
      <HideableSection id="tax-nv-bescheinigung" title="NV-Bescheinigung">
        <NvBescheinigungCard />
      </HideableSection>,
    )

    const hideButtons = screen.getAllByRole('button', { name: /ausblenden/i })
    expect(hideButtons).toHaveLength(1)

    fireEvent.click(hideButtons[0])
    expect(screen.queryByText(/NV-Bescheinigung/i)).not.toBeInTheDocument()
  })
})
