import type { ReactElement } from 'react'
import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { HideableSection } from '~/components/ui/hideable-section'
import { DashboardPreferencesProvider } from '~/contexts/DashboardPreferencesProvider'
import { CompanyCarEtfCard } from './CompanyCarEtfCard'

function renderWithProvider(ui: ReactElement) {
  return render(<DashboardPreferencesProvider>{ui}</DashboardPreferencesProvider>)
}

describe('CompanyCarEtfCard', () => {
  it('renders net salary savings and compounded ETF balance and updates inputs', () => {
    renderWithProvider(<CompanyCarEtfCard />)

    fireEvent.click(screen.getByRole('button', { name: /Dienstwagen 1 % vs\. 0,25 %/i }))
    expect(screen.getByText(/Monatliche Netto-Ersparnis/i)).toBeInTheDocument()
    expect(screen.getByText(/ETF-Endvermögen/i)).toBeInTheDocument()

    const priceInput = screen.getByLabelText(/Bruttolistenpreis/i)
    fireEvent.change(priceInput, { target: { value: '65000' } })
    expect(priceInput).toHaveValue(65000)
  })

  it('supports hiding inside HideableSection without duplicate hide buttons', () => {
    renderWithProvider(
      <HideableSection id="savings-company-car-etf" title="Dienstwagen 1 % vs. 0,25 % E-Auto → ETF">
        <CompanyCarEtfCard />
      </HideableSection>,
    )

    const hideButtons = screen.getAllByRole('button', { name: /ausblenden/i })
    expect(hideButtons).toHaveLength(1)

    fireEvent.click(hideButtons[0])
    expect(screen.queryByText(/Dienstwagen 1 % vs\. 0,25 %/i)).not.toBeInTheDocument()
  })
})
