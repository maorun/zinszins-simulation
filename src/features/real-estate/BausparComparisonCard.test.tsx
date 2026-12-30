import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { BausparComparisonCard } from './BausparComparisonCard'

describe('BausparComparisonCard', () => {
  it('renders the card title and collapses by default', () => {
    render(<BausparComparisonCard />)

    expect(screen.getByText(/Bausparvertrag vs\. ETF-Sparplan/)).toBeInTheDocument()
    expect(screen.queryByText(/Bauspardarlehen:/)).not.toBeInTheDocument()
  })

  it('renders comparison summary output when opened', () => {
    render(<BausparComparisonCard defaultOpen />)

    expect(screen.getByText('Bausparvertrag')).toBeInTheDocument()
    expect(screen.getByText('ETF-Sparplan + Marktdarlehen')).toBeInTheDocument()
    expect(screen.getByText(/Zuteilung nach \d+ Monaten/)).toBeInTheDocument()
    expect(screen.getByText(/Wohnungsbauprämie:/)).toBeInTheDocument()
    expect(screen.getByText(/Netto-Finanzierungskosten \(Bauspar vs\. ETF\):/)).toBeInTheDocument()
    expect(screen.getByText(/Vorteil (Bausparvertrag|ETF \+ Marktdarlehen):/)).toBeInTheDocument()
  })

  it('updates Wohnungsbauprämie eligibility and comparison when inputs change', () => {
    render(<BausparComparisonCard defaultOpen />)

    const incomeInput = screen.getByLabelText(/Zu versteuerndes Einkommen/)
    fireEvent.change(incomeInput, { target: { value: '50000' } })
    expect(screen.getByText(/0,00 € \(nicht berechtigt\)/)).toBeInTheDocument()

    const etfReturnInput = screen.getByLabelText(/Erwartete ETF-Rendite/)
    fireEvent.change(etfReturnInput, { target: { value: '1' } })
    const marketRateInput = screen.getByLabelText(/Marktzins Restdarlehen/)
    fireEvent.change(marketRateInput, { target: { value: '7' } })

    expect(screen.getByText(/Vorteil Bausparvertrag:/)).toBeInTheDocument()
  })
})
