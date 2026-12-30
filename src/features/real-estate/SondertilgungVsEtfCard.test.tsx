import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { SondertilgungVsEtfCard } from './SondertilgungVsEtfCard'

describe('SondertilgungVsEtfCard', () => {
  it('renders collapsed by default and expands when clicked', async () => {
    const user = userEvent.setup()
    render(<SondertilgungVsEtfCard />)

    expect(screen.getByText('Sondertilgung vs. ETF-Sparplan')).toBeInTheDocument()
    expect(screen.queryByLabelText('Restschuld (€)')).not.toBeInTheDocument()

    await user.click(screen.getByText('Sondertilgung vs. ETF-Sparplan'))

    expect(screen.getByLabelText('Restschuld (€)')).toHaveValue(300000)
    expect(screen.getByText('Break-Even ETF-Rendite')).toBeInTheDocument()
    expect(screen.getByText('Zinsersparnis (Sondertilgung)')).toBeInTheDocument()
    expect(screen.getByText('ETF-Endwert (nach Steuern)')).toBeInTheDocument()
  })

  it('displays break-even return and updates comparison reactively when inputs change', async () => {
    const user = userEvent.setup()
    render(<SondertilgungVsEtfCard defaultOpen />)

    // At default 7% ETF vs 3.5% loan, ETF wins and break-even is ~4.37 % p.a.
    expect(screen.getByText(/ETF-Sparplan im Vorteil/)).toBeInTheDocument()
    const initialBreakEven = screen.getByText(/\d+,\d{2} % p\.a\./).textContent
    expect(initialBreakEven).toBeTruthy()

    // Lower ETF return to 2% -> Sondertilgung should win
    const etfInput = screen.getByLabelText('ETF-Bruttorendite (% p.a.)')
    await user.clear(etfInput)
    await user.type(etfInput, '2')

    expect(screen.getByText(/Sondertilgung im Vorteil/)).toBeInTheDocument()

    // Increase loan interest rate to 6% -> break-even return increases
    const loanRateInput = screen.getByLabelText('Sollzinssatz (% p.a.)')
    await user.clear(loanRateInput)
    await user.type(loanRateInput, '6')

    const updatedBreakEven = screen.getByText(/\d+,\d{2} % p\.a\./).textContent
    expect(updatedBreakEven).not.toBe(initialBreakEven)
  })
})
