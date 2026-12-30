import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { VorabpauschaleLiquidityCard } from './VorabpauschaleLiquidityCard'

describe('VorabpauschaleLiquidityCard', () => {
  it('renders the card title collapsed by default', () => {
    render(<VorabpauschaleLiquidityCard />)

    expect(screen.getByText(/Vorabpauschale-Liquiditätsplaner \(Januar\)/)).toBeInTheDocument()
    expect(screen.queryByText(/Geschätzte Januar-Steuerabbuchung/)).not.toBeInTheDocument()
  })

  it('displays January tax debit, monthly reserve, and shortfall warning when cash reserve is insufficient', () => {
    render(<VorabpauschaleLiquidityCard defaultOpen />)

    expect(screen.getByText(/Geschätzte Januar-Steuerabbuchung/)).toBeInTheDocument()
    expect(screen.getByText(/326,97/)).toBeInTheDocument()
    expect(screen.getAllByText(/27,25/).length).toBeGreaterThan(0)
    expect(screen.getByText(/Liquiditätslücke auf dem Verrechnungskonto/)).toBeInTheDocument()
    expect(screen.getByText(/126,97/)).toBeInTheDocument()
  })

  it('clears shortfall warning when cash reserve covers January tax debit', () => {
    render(<VorabpauschaleLiquidityCard defaultOpen />)

    const cashInput = screen.getByLabelText(/Aktuelle Cash-Reserve Verrechnungskonto/)
    fireEvent.change(cashInput, { target: { value: '500' } })

    expect(screen.getByText(/Cash-Reserve für Januar ausreichend/)).toBeInTheDocument()
    expect(screen.getByText(/173,03/)).toBeInTheDocument()
  })

  it('shows allowance coverage status when Sparer-Pauschbetrag covers Vorabpauschale', () => {
    render(<VorabpauschaleLiquidityCard defaultOpen />)

    const allowanceInput = screen.getByLabelText(/Verbleibender Sparer-Pauschbetrag/)
    fireEvent.change(allowanceInput, { target: { value: '2000' } })

    expect(screen.getByText(/Durch Sparer-Pauschbetrag gedeckt/)).toBeInTheDocument()
  })

  it('shows zero Vorabpauschale notice on negative annual return', () => {
    render(<VorabpauschaleLiquidityCard defaultOpen />)

    const returnInput = screen.getByLabelText(/Erwartete Jahresrendite/)
    fireEvent.change(returnInput, { target: { value: '-5' } })

    expect(
      screen.getByText(/Bei negativer oder nullprozentiger Jahresrendite fällt keine Vorabpauschale an/),
    ).toBeInTheDocument()
  })
})
