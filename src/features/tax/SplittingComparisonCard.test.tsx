import type { ReactElement } from 'react'
import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { HideableSection } from '~/components/ui/hideable-section'
import { DashboardPreferencesProvider } from '~/contexts/DashboardPreferencesProvider'
import { SplittingComparisonCard } from './SplittingComparisonCard'

function renderWithProvider(ui: ReactElement) {
  return render(<DashboardPreferencesProvider>{ui}</DashboardPreferencesProvider>)
}

describe('SplittingComparisonCard', () => {
  it('renders header and expands to show splitting tax comparison', () => {
    renderWithProvider(<SplittingComparisonCard />)
    fireEvent.click(screen.getByText('Ehegattensplitting vs. Einzelveranlagung'))

    expect(screen.getByText('Einzelveranlagung (Summe)')).toBeInTheDocument()
    expect(screen.getByText('Zusammenveranlagung (Splitting)')).toBeInTheDocument()
    expect(screen.getByText('Splitting-Vorteil (§ 32a Abs. 5)')).toBeInTheDocument()
  })

  it('shows zero splitting advantage when incomes are set equal', () => {
    renderWithProvider(<SplittingComparisonCard />)
    fireEvent.click(screen.getByText('Ehegattensplitting vs. Einzelveranlagung'))

    fireEvent.change(screen.getByLabelText('Partner A: Einkünfte zvE (€)'), { target: { value: '50000' } })
    fireEvent.change(screen.getByLabelText('Partner B: Einkünfte zvE (€)'), { target: { value: '50000' } })
    fireEvent.change(screen.getByLabelText('Partner A: Kapitalerträge (€)'), { target: { value: '1000' } })
    fireEvent.change(screen.getByLabelText('Partner B: Kapitalerträge (€)'), { target: { value: '1000' } })

    expect(screen.getByText('0,00 €')).toBeInTheDocument()
  })

  it('supports hiding inside HideableSection without duplicate hide buttons', () => {
    renderWithProvider(
      <HideableSection id="tax-splitting-comparison" title="Ehegattensplitting vs. Einzelveranlagung">
        <SplittingComparisonCard />
      </HideableSection>,
    )

    const hideButtons = screen.getAllByRole('button', { name: /ausblenden/i })
    expect(hideButtons).toHaveLength(1)

    fireEvent.click(hideButtons[0])
    expect(screen.queryByText('Ehegattensplitting vs. Einzelveranlagung')).not.toBeInTheDocument()
  })
})
