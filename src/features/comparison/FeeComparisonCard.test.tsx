import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { FeeComparisonCard } from './FeeComparisonCard'
import { compareBrokerFees, getDefaultFeeComparisonInput } from '@domain/fee-comparison'
import { formatCurrency, formatPercentage } from '../../utils/currency'

describe('FeeComparisonCard', () => {
  it('renders title, inputs, and both fee profile sections', () => {
    render(<FeeComparisonCard />)

    expect(screen.getByText('Broker- & ETF-Gebührenvergleich')).toBeInTheDocument()
    expect(screen.getByLabelText(/Anfangskapital/)).toBeInTheDocument()
    expect(screen.getByLabelText(/Sparrate/)).toBeInTheDocument()
    expect(screen.getByLabelText(/Anlagehorizont/)).toBeInTheDocument()
    expect(screen.getByLabelText(/Bruttorendite/)).toBeInTheDocument()

    expect(screen.getAllByText('Filialbank / Aktiver Fonds').length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText('Günstiger ETF-Sparplan').length).toBeGreaterThanOrEqual(1)
  })

  it('renders net wealth difference and fee drag for default configuration', () => {
    render(<FeeComparisonCard />)

    const expected = compareBrokerFees(getDefaultFeeComparisonInput())
    const normalize = (s: string) => s.replace(/\u00a0/g, ' ')
    const expectedAdvantage = normalize(formatCurrency(expected.netWealthDifferenceEuro))
    const expectedHighFeeDrag = normalize(
      `${formatCurrency(expected.highFee.feeDragEuro)} (${formatPercentage(expected.highFee.feeDragPercent)})`,
    )
    const expectedLowCostDrag = normalize(
      `${formatCurrency(expected.lowCost.feeDragEuro)} (${formatPercentage(expected.lowCost.feeDragPercent)})`,
    )

    expect(screen.getByText(new RegExp(expectedAdvantage.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))).toBeInTheDocument()
    expect(screen.getAllByText(/Gebühren-Drag/)).toHaveLength(2)
    expect(screen.getByText(expectedHighFeeDrag)).toBeInTheDocument()
    expect(screen.getByText(expectedLowCostDrag)).toBeInTheDocument()
  })

  it('updates net wealth difference when horizon years change', () => {
    render(<FeeComparisonCard />)

    const yearsInput = screen.getByLabelText(/Anlagehorizont/)
    fireEvent.change(yearsInput, { target: { value: '30' } })

    const updated = compareBrokerFees({ ...getDefaultFeeComparisonInput(), years: 30 })
    const updatedAdvantage = formatCurrency(updated.netWealthDifferenceEuro).replace(/\u00a0/g, ' ')
    expect(screen.getByText(new RegExp(updatedAdvantage.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))).toBeInTheDocument()
  })
})
