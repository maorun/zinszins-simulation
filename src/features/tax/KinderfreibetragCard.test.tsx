import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { KinderfreibetragCard } from './KinderfreibetragCard'

describe('KinderfreibetragCard', () => {
  it('renders the card title and collapses by default', () => {
    render(<KinderfreibetragCard />)

    expect(screen.getByText(/Kindergeld- & Kinderfreibetrag-Optimierer/)).toBeInTheDocument()
    expect(screen.queryByText(/Kindergeld-ETF-Sparplan/)).not.toBeInTheDocument()
  })

  it('renders Günstigerprüfung outcome and child ETF projection when open', () => {
    render(<KinderfreibetragCard defaultOpen />)

    expect(screen.getByText(/Günstiger: Kinderfreibetrag/)).toBeInTheDocument()
    expect(screen.getByText(/9\.756,00/)).toBeInTheDocument()
    expect(screen.getByText(/Kindergeld-ETF-Sparplan \(18 Jahre\)/)).toBeInTheDocument()
    expect(screen.getByText(/Endkapital mit 18/)).toBeInTheDocument()
    expect(screen.getByText(/55\.080,00/)).toBeInTheDocument()
  })

  it('switches favorable option to Kindergeld when marginal tax rate is lowered', () => {
    render(<KinderfreibetragCard defaultOpen />)

    const taxRateInput = screen.getByLabelText(/Grenzsteuersatz \(%\)/)
    fireEvent.change(taxRateInput, { target: { value: '20' } })

    expect(screen.getByText(/Günstiger: Kindergeld/)).toBeInTheDocument()
  })

  it('halves the allowance when switching to single filing status', () => {
    render(<KinderfreibetragCard defaultOpen />)

    fireEvent.click(screen.getByRole('button', { name: /Einzelveranlagt \/ Getrennt/ }))

    expect(screen.getByText(/4\.878,00/)).toBeInTheDocument()
    expect(screen.getByText(/1\.530,00/)).toBeInTheDocument()
  })
})
