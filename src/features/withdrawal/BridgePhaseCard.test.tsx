import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { BridgePhaseCard } from './BridgePhaseCard'

describe('BridgePhaseCard', () => {
  it('renders the card title and collapses by default', () => {
    render(<BridgePhaseCard />)

    expect(screen.getByText(/Vorruhestand-Überbrückungsrechner/)).toBeInTheDocument()
    expect(screen.queryByText(/Überbrückungsphase \(9 Jahre\)/)).not.toBeInTheDocument()
  })

  it('renders bridge-phase and post-pension summary when open', () => {
    render(<BridgePhaseCard defaultOpen />)

    expect(screen.getByText(/Überbrückungsphase \(9 Jahre\)/)).toBeInTheDocument()
    expect(screen.getByText(/Ab Renteneintritt/)).toBeInTheDocument()
    expect(screen.getByText(/35\.400,00/)).toBeInTheDocument()
    expect(screen.getByText(/12\.000,00/)).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent(/Kapital reicht über den gesamten Planungshorizont/)
  })

  it('updates summary and survival status when inputs change', () => {
    render(<BridgePhaseCard defaultOpen />)

    const portfolioInput = screen.getByLabelText(/Startvermögen \(€\)/)
    fireEvent.change(portfolioInput, { target: { value: '150000' } })

    expect(screen.getByRole('status')).toHaveTextContent(/Kapitalverzehr vorzeitig im Alter von/)

    const retirementAgeInput = screen.getByLabelText(/Frührentenalter \(Jahre\)/)
    fireEvent.change(retirementAgeInput, { target: { value: '60' } })

    expect(screen.getByText(/Überbrückungsphase \(7 Jahre\)/)).toBeInTheDocument()
  })
})
