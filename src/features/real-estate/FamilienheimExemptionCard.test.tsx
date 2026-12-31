import type { ReactElement } from 'react'
import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { HideableSection } from '~/components/ui/hideable-section'
import { DashboardPreferencesProvider } from '~/contexts/DashboardPreferencesProvider'
import { FamilienheimExemptionCard } from './FamilienheimExemptionCard'

function renderWithProvider(ui: ReactElement) {
  return render(<DashboardPreferencesProvider>{ui}</DashboardPreferencesProvider>)
}

describe('FamilienheimExemptionCard', () => {
  it('renders header and expands to show 200 sqm pro-rata exemption for child', () => {
    renderWithProvider(<FamilienheimExemptionCard />)
    fireEvent.click(screen.getByText('Familienheim-Steuerbefreiung (§ 13 ErbStG)'))

    expect(screen.getByText('83.3 %')).toBeInTheDocument()
    expect(screen.getByText('Geschätzte Erbschaftsteuer')).toBeInTheDocument()
  })

  it('grants 100% exemption when spouse switch is enabled', () => {
    renderWithProvider(<FamilienheimExemptionCard />)
    fireEvent.click(screen.getByText('Familienheim-Steuerbefreiung (§ 13 ErbStG)'))

    fireEvent.click(screen.getByLabelText(/Ehegatte \/ Lebenspartner/))
    expect(screen.getByText('100.0 %')).toBeInTheDocument()
  })

  it('supports hiding inside HideableSection without duplicate hide buttons', () => {
    renderWithProvider(
      <HideableSection id="immobilien-familienheim" title="Familienheim-Steuerbefreiung (§ 13 ErbStG)">
        <FamilienheimExemptionCard />
      </HideableSection>,
    )

    const hideButtons = screen.getAllByRole('button', { name: /ausblenden/i })
    expect(hideButtons).toHaveLength(1)

    fireEvent.click(hideButtons[0])
    expect(screen.queryByText('Familienheim-Steuerbefreiung (§ 13 ErbStG)')).not.toBeInTheDocument()
  })
})
