import type { ReactElement } from 'react'
import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { HideableSection } from '~/components/ui/hideable-section'
import { DashboardPreferencesProvider } from '~/contexts/DashboardPreferencesProvider'
import { ChildcareTaxReliefCard } from './ChildcareTaxReliefCard'

function renderWithProvider(ui: ReactElement) {
  return render(<DashboardPreferencesProvider>{ui}</DashboardPreferencesProvider>)
}

describe('ChildcareTaxReliefCard', () => {
  it('renders header and expands to show deductible amount and ETF projection', () => {
    renderWithProvider(<ChildcareTaxReliefCard />)
    fireEvent.click(screen.getByText('Kinderbetreuungskosten & Spar-Boost (§ 10 EStG)'))

    expect(screen.getByText('Absetzbar gesamt (€/Jahr)')).toBeInTheDocument()
    expect(screen.getByText('7.200,00 €')).toBeInTheDocument()
    expect(screen.getByText('ETF-Endkapital aus Ersparnis')).toBeInTheDocument()
  })

  it('caps deduction at 4,800 EUR per child when costs exceed 6,000 EUR', () => {
    renderWithProvider(<ChildcareTaxReliefCard />)
    fireEvent.click(screen.getByText('Kinderbetreuungskosten & Spar-Boost (§ 10 EStG)'))

    fireEvent.change(screen.getByLabelText('Betreuungskosten/Kind (€/Jahr)'), { target: { value: '10000' } })
    expect(screen.getByText('9.600,00 €')).toBeInTheDocument()
  })

  it('supports hiding inside HideableSection without duplicate hide buttons', () => {
    renderWithProvider(
      <HideableSection id="tax-childcare-relief" title="Kinderbetreuungskosten & Spar-Boost (§ 10 EStG)">
        <ChildcareTaxReliefCard />
      </HideableSection>,
    )

    const hideButtons = screen.getAllByRole('button', { name: /ausblenden/i })
    expect(hideButtons).toHaveLength(1)

    fireEvent.click(hideButtons[0])
    expect(screen.queryByText('Kinderbetreuungskosten & Spar-Boost (§ 10 EStG)')).not.toBeInTheDocument()
  })
})
