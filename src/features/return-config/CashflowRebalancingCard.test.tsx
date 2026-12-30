import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { CashflowRebalancingCard } from './CashflowRebalancingCard'

describe('CashflowRebalancingCard', () => {
  it('renders the card title and collapses by default', () => {
    render(<CashflowRebalancingCard />)

    expect(screen.getByText(/Cash-Flow-Rebalancing \(Sparplan\)/)).toBeInTheDocument()
    expect(screen.queryByText(/Monatliche Sparplan-Aufteilung/)).not.toBeInTheDocument()
  })

  it('toggles between cash-flow rebalancing and sell-and-buy mode', () => {
    render(<CashflowRebalancingCard defaultOpen />)

    const toggle = screen.getByRole('switch', { name: /Cash-Flow-Rebalancing aktivieren/ })
    expect(toggle).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByText(/Aktiver Modus: Sparraten-Steuerung ohne steuerschädliche Verkäufe/)).toBeInTheDocument()

    fireEvent.click(toggle)

    expect(toggle).toHaveAttribute('aria-checked', 'false')
    expect(screen.getByText(/Aktiver Modus: Klassisches jährliches Sell-&-Buy-Rebalancing/)).toBeInTheDocument()
    // In sell-and-buy mode, 500 EUR is split 70/30 -> 350,00 € and 150,00 €
    expect(screen.getByText(/350,00/)).toBeInTheDocument()
    expect(screen.getByText(/150,00/)).toBeInTheDocument()
  })

  it('displays tax savings and monthly allocation breakdown', () => {
    render(<CashflowRebalancingCard defaultOpen />)

    expect(screen.getByText(/Steuerersparnis durch Cash-Flow-Rebalancing:/)).toBeInTheDocument()
    expect(screen.getByText(/Endvermögensvorteil gegenüber Sell-&-Buy:/)).toBeInTheDocument()
    expect(screen.getByText(/Monatliche Sparplan-Aufteilung \(nächster Beitrag\)/)).toBeInTheDocument()
    expect(screen.getByText(/Aktien-ETF \(30 % Teilfreistellung\)/)).toBeInTheDocument()
    expect(screen.getByText(/Anleihen-ETF \(0 % Teilfreistellung\)/)).toBeInTheDocument()
  })

  it('updates simulation output when monthly contribution changes', () => {
    render(<CashflowRebalancingCard defaultOpen />)

    const contributionInput = screen.getByLabelText(/Monatliche Sparrate \(€\)/)
    fireEvent.change(contributionInput, { target: { value: '1000' } })

    const toggle = screen.getByRole('switch', { name: /Cash-Flow-Rebalancing aktivieren/ })
    fireEvent.click(toggle)

    // In sell-and-buy mode with 1000 EUR and 70/30 target -> 700,00 € and 300,00 €
    expect(screen.getByText(/700,00/)).toBeInTheDocument()
    expect(screen.getByText(/300,00/)).toBeInTheDocument()
  })
})
