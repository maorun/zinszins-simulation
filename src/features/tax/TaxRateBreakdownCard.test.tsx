import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { TaxRateBreakdownCard } from './TaxRateBreakdownCard'

describe('TaxRateBreakdownCard', () => {
  it('renders the card title and collapses by default', () => {
    render(<TaxRateBreakdownCard />)

    expect(screen.getByText(/Abgeltungsteuer-, Soli- & Kirchensteuer-Aufschlüsselung/)).toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })

  it('renders the breakdown table for 0%, 8%, and 9% church tax rates', () => {
    render(<TaxRateBreakdownCard defaultOpen />)

    const table = screen.getByRole('table')
    const rows = within(table).getAllByRole('row')

    // Header + 3 church tax rate rows (0%, 8%, 9%)
    expect(rows).toHaveLength(4)

    expect(within(rows[1]).getByText('0 % (keine)')).toBeInTheDocument()
    expect(within(rows[1]).getByText('25,00 %')).toBeInTheDocument()
    expect(within(rows[1]).getByText('1,375 %')).toBeInTheDocument()
    expect(within(rows[1]).getByText('0,000 %')).toBeInTheDocument()
    expect(within(rows[1]).getByText('26,3750 %')).toBeInTheDocument()

    expect(within(rows[2]).getByText('8 % (BY / BW)')).toBeInTheDocument()
    expect(within(rows[2]).getByText('24,51 %')).toBeInTheDocument()
    expect(within(rows[2]).getByText('1,348 %')).toBeInTheDocument()
    expect(within(rows[2]).getByText('1,961 %')).toBeInTheDocument()
    expect(within(rows[2]).getByText('27,8186 %')).toBeInTheDocument()

    expect(within(rows[3]).getByText('9 % (übrige Länder)')).toBeInTheDocument()
    expect(within(rows[3]).getByText('24,45 %')).toBeInTheDocument()
    expect(within(rows[3]).getByText('1,345 %')).toBeInTheDocument()
    expect(within(rows[3]).getByText('2,200 %')).toBeInTheDocument()
    expect(within(rows[3]).getByText('27,9951 %')).toBeInTheDocument()
  })

  it('updates tax calculation when inputs and church tax button change', () => {
    render(<TaxRateBreakdownCard defaultOpen />)

    const gainInput = screen.getByLabelText(/Kapitalertrag brutto/)
    const tfsInput = screen.getByLabelText(/Teilfreistellung/)
    const spbInput = screen.getByLabelText(/Sparer-Pauschbetrag/)

    fireEvent.change(gainInput, { target: { value: '10000' } })
    fireEvent.change(tfsInput, { target: { value: '0' } })
    fireEvent.change(spbInput, { target: { value: '0' } })

    const button0 = screen.getByRole('button', { name: '0 % (keine)' })
    fireEvent.click(button0)

    expect(screen.getByText(/Gesamtsteuer \(26,3750 %\):/)).toBeInTheDocument()
    expect(screen.getAllByText(/2\.637,50/).length).toBeGreaterThanOrEqual(1)
  })
})
