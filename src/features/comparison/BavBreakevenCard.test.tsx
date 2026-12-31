import type { ReactElement } from 'react'
import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { HideableSection } from '~/components/ui/hideable-section'
import { DashboardPreferencesProvider } from '~/contexts/DashboardPreferencesProvider'
import { BavBreakevenCard } from './BavBreakevenCard'

function renderWithProvider(ui: ReactElement) {
  return render(<DashboardPreferencesProvider>{ui}</DashboardPreferencesProvider>)
}

describe('BavBreakevenCard', () => {
  it('renders header and expands to show breakeven employer match percentage', () => {
    renderWithProvider(<BavBreakevenCard />)
    fireEvent.click(screen.getByText('bAV Arbeitgeberzuschuss-Breakeven (§ 1a BetrAVG)'))

    expect(screen.getByText('Erforderlicher AG-Zuschuss')).toBeInTheDocument()
    expect(screen.getByText('bAV-Nettorente (€/Monat)')).toBeInTheDocument()
    expect(screen.getByText('ETF-Nettoentnahme (€/Monat)')).toBeInTheDocument()
  })

  it('shows bAV advantage when employer match is raised to 100%', () => {
    renderWithProvider(<BavBreakevenCard />)
    fireEvent.click(screen.getByText('bAV Arbeitgeberzuschuss-Breakeven (§ 1a BetrAVG)'))

    const matchInput = screen.getByLabelText('Arbeitgeberzuschuss (%)')
    fireEvent.change(matchInput, { target: { value: '100' } })

    expect(screen.getByText(/bAV lohnt sich beim aktuellen Zuschuss/)).toBeInTheDocument()
  })

  it('supports hiding inside HideableSection without duplicate hide buttons', () => {
    renderWithProvider(
      <HideableSection id="bav-breakeven" title="bAV Arbeitgeberzuschuss-Breakeven (§ 1a BetrAVG)">
        <BavBreakevenCard />
      </HideableSection>,
    )

    const hideButtons = screen.getAllByRole('button', { name: /ausblenden/i })
    expect(hideButtons).toHaveLength(1)

    fireEvent.click(hideButtons[0])
    expect(screen.queryByText('bAV Arbeitgeberzuschuss-Breakeven (§ 1a BetrAVG)')).not.toBeInTheDocument()
  })
})
