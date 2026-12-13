import { describe, it, expect, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { CashFlowStatement } from './CashFlowStatement'
import { buildCashFlowStatement, type CashFlowInput } from '../../../utils/cash-flow'

const barProps = vi.hoisted(() => ({ last: undefined as undefined | { data: { datasets: Array<Record<string, unknown>> } } }))

vi.mock('react-chartjs-2', () => ({
  Bar: vi.fn(({ id, data }) => {
    barProps.last = { data }
    return <canvas id={id} data-testid="cash-flow-chart" />
  }),
}))

const base: CashFlowInput = {
  year: 2030,
  openingCapital: 100000,
  endkapital: 100000,
  einzahlungen: 0,
  zinsen: 0,
  steuer: 0,
  entnahme: 0,
  sonstigeEinnahmen: 0,
}

describe('CashFlowStatement', () => {
  it('marks a year with a shortfall and no other year', () => {
    const statement = buildCashFlowStatement([
      { ...base, year: 2030, endkapital: 104000, zinsen: 4000 },
      { ...base, year: 2031, openingCapital: 104000, endkapital: 98000, zinsen: 4000, entnahme: 10000 },
    ])
    render(<CashFlowStatement statement={statement} />)

    const shortfallRow = screen.getByTestId('cash-flow-row-2031')
    const okRow = screen.getByTestId('cash-flow-row-2030')

    expect(within(shortfallRow).getByTestId('cash-flow-shortfall')).toBeInTheDocument()
    expect(within(okRow).queryByTestId('cash-flow-shortfall')).not.toBeInTheDocument()
    expect(screen.getAllByTestId('cash-flow-shortfall')).toHaveLength(1)
    expect(screen.getByRole('alert')).toHaveTextContent('1 Jahr hat einen negativen Saldo')
  })

  it('marks the shortfall year in the chart and colors each category', () => {
    const statement = buildCashFlowStatement([
      { ...base, year: 2030, endkapital: 104000, zinsen: 4000 },
      { ...base, year: 2031, openingCapital: 104000, endkapital: 98000, zinsen: 4000, entnahme: 10000 },
    ])
    render(<CashFlowStatement statement={statement} />)

    const datasets = barProps.last!.data.datasets
    const line = datasets.find(d => d.label === 'Kumuliert')!
    expect(line.pointRadius).toEqual([3, 6])
    expect((line.pointBackgroundColor as string[])[1]).toBe('rgb(220, 38, 38)')
    const colors = datasets.filter(d => d.type === 'bar').map(d => d.backgroundColor)
    expect(new Set(colors).size).toBe(5)
  })

  it('shows no mark when all balances are positive', () => {
    const statement = buildCashFlowStatement([{ ...base, endkapital: 105000, zinsen: 5000 }])
    render(<CashFlowStatement statement={statement} />)

    expect(screen.queryByTestId('cash-flow-shortfall')).not.toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('renders the cumulative amount and the chart', () => {
    const statement = buildCashFlowStatement([
      { ...base, year: 2030, endkapital: 105000, zinsen: 5000 },
      { ...base, year: 2031, openingCapital: 105000, endkapital: 110000, zinsen: 5000 },
    ])
    render(<CashFlowStatement statement={statement} />)

    expect(screen.getByTestId('cash-flow-chart')).toBeInTheDocument()
    expect(within(screen.getByTestId('cash-flow-row-2031')).getAllByRole('cell')[7]).toHaveTextContent('10.000')
  })

  it('shows a placeholder without data', () => {
    render(<CashFlowStatement statement={[]} />)
    expect(screen.getByText(/Keine Daten verfügbar/)).toBeInTheDocument()
  })
})
