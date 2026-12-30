import { describe, it, expect } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { PensionThreeWayComparisonCard } from './PensionThreeWayComparisonCard'

describe('PensionThreeWayComparisonCard', () => {
  it('renders collapsed by default with card header', () => {
    render(<PensionThreeWayComparisonCard />)

    expect(screen.getByText(/Riester vs\. Rürup vs\. bAV vs\. ETF-Sparplan/i)).toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })

  it('expands and renders the four-column comparison table with all 4 options', async () => {
    const user = userEvent.setup()
    render(<PensionThreeWayComparisonCard />)

    await user.click(screen.getByText(/Riester vs\. Rürup vs\. bAV vs\. ETF-Sparplan/i))

    const table = screen.getByRole('table')
    expect(table).toBeInTheDocument()

    const headers = within(table).getAllByRole('columnheader')
    expect(headers).toHaveLength(5) // Kennzahl + 4 options
    expect(headers[1]).toHaveTextContent('Riester-Rente')
    expect(headers[2]).toHaveTextContent('Rürup (Basisrente)')
    expect(headers[3]).toHaveTextContent('bAV (Betriebsrente)')
    expect(headers[4]).toHaveTextContent('Privater ETF-Sparplan')

    expect(within(table).getByText('Netto-Eigenaufwand / Monat')).toBeInTheDocument()
    expect(within(table).getByText('Brutto-Rentenkapital')).toBeInTheDocument()
    expect(within(table).getByText('Netto-Rente / Monat (nach Steuern)')).toBeInTheDocument()
    expect(within(table).getByText('Break-even-Alter')).toBeInTheDocument()
    expect(within(table).getByText('Rang')).toBeInTheDocument()
  })

  it('updates comparison results when inputs change', async () => {
    const user = userEvent.setup()
    render(<PensionThreeWayComparisonCard />)

    await user.click(screen.getByText(/Riester vs\. Rürup vs\. bAV vs\. ETF-Sparplan/i))

    const contributionInput = screen.getByLabelText(/Monatlicher Bruttobeitrag/i) as HTMLInputElement
    const tableBefore = screen.getByRole('table').textContent

    await user.clear(contributionInput)
    await user.type(contributionInput, '600')

    const tableAfter = screen.getByRole('table').textContent
    expect(tableAfter).not.toBe(tableBefore)
    expect(screen.getByText(/Bestes Netto-Ergebnis/i)).toBeInTheDocument()
  })
})
