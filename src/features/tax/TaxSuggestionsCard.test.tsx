import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { TaxSuggestionsCard } from './TaxSuggestionsCard'
import type { BankAccount } from '@domain/freistellungsauftrag-optimization'

const props = (accounts: BankAccount[]) => ({
  totalFreibetrag: 1000,
  accounts,
  steuerlast: 26.375,
  teilfreistellungsquote: 0,
})

describe('TaxSuggestionsCard', () => {
  it('shows suggestions with action and saving for an unused allowance', () => {
    render(
      <TaxSuggestionsCard {...props([{ id: 'a', name: 'DKB', expectedCapitalGains: 1000, assignedFreibetrag: 0 }])} />,
    )
    expect(screen.getByText('Steueroptimierungsvorschläge')).toBeInTheDocument()
    expect(screen.getByText('Ungenutzten Sparerpauschbetrag zuweisen')).toBeInTheDocument()
    expect(screen.getByText(/Weisen Sie 1\.000,00 € Freistellungsauftrag/)).toBeInTheDocument()
    expect(screen.getAllByRole('listitem')).toHaveLength(1)
    expect(screen.getAllByText(/263,75/)).toHaveLength(2)
    expect(screen.getByText(/Geschätzte Ersparnis gesamt/)).toBeInTheDocument()
  })

  it('lists suggestions by descending saving and shows their sum', () => {
    render(
      <TaxSuggestionsCard
        {...props([
          { id: 'a', name: 'Leer', expectedCapitalGains: 0, assignedFreibetrag: 600 },
          { id: 'b', name: 'Depot', expectedCapitalGains: 1000, assignedFreibetrag: 0 },
        ])}
      />,
    )
    const items = screen.getAllByRole('listitem')
    expect(items).toHaveLength(2)
    expect(items[0]).toHaveTextContent('Freistellungsaufträge umverteilen')
    expect(items[1]).toHaveTextContent('Ungenutzten Sparerpauschbetrag zuweisen')
    expect(screen.getByText(/Geschätzte Ersparnis gesamt: .*263,75/)).toBeInTheDocument()
  })

  it('shows the empty state when the allowance is fully used', () => {
    render(
      <TaxSuggestionsCard
        {...props([{ id: 'a', name: 'DKB', expectedCapitalGains: 1000, assignedFreibetrag: 1000 }])}
      />,
    )
    expect(screen.getByText(/Keine Optimierungsvorschläge/)).toBeInTheDocument()
    expect(screen.queryByText(/Geschätzte Ersparnis gesamt/)).not.toBeInTheDocument()
  })

  it('shows the empty state without accounts', () => {
    render(<TaxSuggestionsCard {...props([])} />)
    expect(screen.getByText(/Keine Optimierungsvorschläge/)).toBeInTheDocument()
  })
})
