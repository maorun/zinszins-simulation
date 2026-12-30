import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { GoldEtcTaxCard } from './GoldEtcTaxCard'

describe('GoldEtcTaxCard', () => {
  it('renders the card title and collapses by default', () => {
    render(<GoldEtcTaxCard />)

    expect(screen.getByText(/Gold- & ETC-Haltefrist-Steuerrechner/)).toBeInTheDocument()
    expect(screen.queryByText(/Physischer Gold-ETC \(z\. B\. Xetra-Gold\)/)).not.toBeInTheDocument()
  })

  it('renders comparison output for holding period > 12 months', () => {
    render(<GoldEtcTaxCard defaultOpen />)

    expect(screen.getByText(/Physischer Gold-ETC \(z\. B\. Xetra-Gold\)/)).toBeInTheDocument()
    expect(screen.getByText(/Swap- \/ Nicht-physischer ETC/)).toBeInTheDocument()
    expect(screen.getByText(/Steuerfrei \(> 12 Monate Haltefrist, § 23 EStG\)/)).toBeInTheDocument()
    expect(screen.getByText(/Keine Haltefrist – Abgeltungsteuer \(§ 20 EStG\)/)).toBeInTheDocument()
    expect(screen.getByText(/Vorteil physischer ETC:/)).toBeInTheDocument()
    expect(screen.getByText(/15\.000,00/)).toBeInTheDocument()
  })

  it('updates comparison output when holding period is changed to <= 12 months', () => {
    render(<GoldEtcTaxCard defaultOpen />)

    const holdingInput = screen.getByLabelText(/Haltedauer \(Monate\)/)
    fireEvent.change(holdingInput, { target: { value: '10' } })

    expect(screen.getByText(/Steuerpflichtig innerhalb 12 Monate \(§ 23 EStG\)/)).toBeInTheDocument()
    expect(screen.getByText(/Vorteil Swap-ETC:/)).toBeInTheDocument()
    expect(screen.getByText(/1\.750,00/)).toBeInTheDocument()
  })
})
