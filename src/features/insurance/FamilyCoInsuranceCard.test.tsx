import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { FamilyCoInsuranceCard } from './FamilyCoInsuranceCard'

describe('FamilyCoInsuranceCard', () => {
  it('renders the collapsible card header', () => {
    render(<FamilyCoInsuranceCard />)
    expect(screen.getByText(/Familienversicherung-Grenzprüfer \(§ 10 SGB V\)/i)).toBeInTheDocument()
  })

  it('expands and displays within-limit status by default', async () => {
    const user = userEvent.setup()
    render(<FamilyCoInsuranceCard />)

    await user.click(screen.getByText(/Familienversicherung-Grenzprüfer \(§ 10 SGB V\)/i))

    await waitFor(() => {
      expect(screen.getByLabelText(/Bezugsjahr/i)).toBeInTheDocument()
      expect(screen.getByLabelText(/Jährliche Kapitalerträge/i)).toBeInTheDocument()
      expect(screen.getByLabelText(/Sparer-Pauschbetrag/i)).toBeInTheDocument()
      expect(screen.getByLabelText(/Jährliche Mieteinkünfte/i)).toBeInTheDocument()
      expect(screen.getByTestId('family-coinsurance-status')).toBeInTheDocument()
      expect(screen.getByText(/Familienversicherung möglich \(Grenze eingehalten\)/i)).toBeInTheDocument()
    })
  })

  it('shows warning indicator when income exceeds the statutory limit', async () => {
    const user = userEvent.setup()
    render(<FamilyCoInsuranceCard />)

    await user.click(screen.getByText(/Familienversicherung-Grenzprüfer \(§ 10 SGB V\)/i))

    const rentalInput = await screen.findByLabelText(/Jährliche Mieteinkünfte/i)
    // Default capital gains: 3000 - 1000 = 2000/yr (166.67/mo).
    // Adding 6000/yr rental (500/mo) -> 666.67/mo > 565/mo limit.
    fireEvent.change(rentalInput, { target: { value: '6000' } })

    await waitFor(() => {
      const warning = screen.getByTestId('family-coinsurance-warning')
      expect(warning).toBeInTheDocument()
      expect(warning).toHaveAttribute('role', 'alert')
      expect(warning.textContent).toMatch(/Warnung: Einkommensgrenze überschritten/i)
    })
  })

  it('updates monthly limit when changing assessment year', async () => {
    const user = userEvent.setup()
    render(<FamilyCoInsuranceCard />)

    await user.click(screen.getByText(/Familienversicherung-Grenzprüfer \(§ 10 SGB V\)/i))

    const yearSelect = await screen.findByLabelText(/Bezugsjahr/i)
    fireEvent.change(yearSelect, { target: { value: '2024' } })

    await waitFor(() => {
      const summary = screen.getByTestId('family-coinsurance-summary')
      expect(summary.textContent).toContain('505,00')
    })
  })
})
