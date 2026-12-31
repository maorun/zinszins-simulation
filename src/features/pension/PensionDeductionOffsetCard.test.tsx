import type { ReactElement } from 'react'
import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { HideableSection } from '~/components/ui/hideable-section'
import { DashboardPreferencesProvider } from '~/contexts/DashboardPreferencesProvider'
import { PensionDeductionOffsetCard } from './PensionDeductionOffsetCard'

function renderWithProvider(ui: ReactElement) {
  return render(<DashboardPreferencesProvider>{ui}</DashboardPreferencesProvider>)
}

describe('PensionDeductionOffsetCard', () => {
  it('renders header and expands to show § 187a SGB VI buy-in and IRR', () => {
    renderWithProvider(<PensionDeductionOffsetCard />)
    fireEvent.click(screen.getByText('Rentenabschlags-Ausgleich (§ 187a SGB VI)'))

    expect(screen.getByText('Ausgleichsbetrag brutto (§ 187a)')).toBeInTheDocument()
    expect(screen.getByText('Netto-Eigenaufwand (nach Steuer)')).toBeInTheDocument()
    expect(screen.getByText('GRV-Netto-IRR')).toBeInTheDocument()
  })

  it('shows zero buy-in when early retirement age equals 67', () => {
    renderWithProvider(<PensionDeductionOffsetCard />)
    fireEvent.click(screen.getByText('Rentenabschlags-Ausgleich (§ 187a SGB VI)'))

    fireEvent.change(screen.getByLabelText('Geplanter Rentenbeginn (Alter)'), { target: { value: '67' } })
    expect(screen.getAllByText('0,00 €')).toHaveLength(3)
  })

  it('supports hiding inside HideableSection without duplicate hide buttons', () => {
    renderWithProvider(
      <HideableSection id="pension-deduction-offset" title="Rentenabschlags-Ausgleich (§ 187a SGB VI)">
        <PensionDeductionOffsetCard />
      </HideableSection>,
    )

    const hideButtons = screen.getAllByRole('button', { name: /ausblenden/i })
    expect(hideButtons).toHaveLength(1)

    fireEvent.click(hideButtons[0])
    expect(screen.queryByText('Rentenabschlags-Ausgleich (§ 187a SGB VI)')).not.toBeInTheDocument()
  })
})
