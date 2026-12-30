import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { LumpSumVsDcaCard } from './LumpSumVsDcaCard'

describe('LumpSumVsDcaCard', () => {
  it('renders collapsed by default', () => {
    render(<LumpSumVsDcaCard />)

    expect(screen.getByText('Einmalanlage vs. Sparplan-Staffelung (Cost-Averaging)')).toBeInTheDocument()
    expect(screen.queryByLabelText('Anlagebetrag (€)')).not.toBeInTheDocument()
  })

  it('expands and displays both strategy outcomes and net difference', async () => {
    render(<LumpSumVsDcaCard />)

    fireEvent.click(screen.getByText('Einmalanlage vs. Sparplan-Staffelung (Cost-Averaging)'))

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Einmalanlage' })).toBeInTheDocument()
      expect(screen.getByRole('heading', { name: 'Sparplan-Staffelung (DCA)' })).toBeInTheDocument()
      expect(screen.getByText('Gestaffelt über 12 Monate')).toBeInTheDocument()
      expect(screen.getByTestId('net-difference-summary')).toHaveTextContent(/Einmalanlage liegt um/)
    })
  })

  it('updates outcomes when investment amount and phasing preset change', async () => {
    render(<LumpSumVsDcaCard />)

    fireEvent.click(screen.getByText('Einmalanlage vs. Sparplan-Staffelung (Cost-Averaging)'))

    const initialSummary = await screen.findByTestId('net-difference-summary')
    const initialText = initialSummary.textContent

    const amountInput = screen.getByLabelText('Anlagebetrag (€)')
    fireEvent.change(amountInput, { target: { value: '100000' } })

    fireEvent.click(screen.getByRole('button', { name: '24 Monate' }))

    await waitFor(() => {
      expect(screen.getByText('Gestaffelt über 24 Monate')).toBeInTheDocument()
      expect(screen.getByTestId('net-difference-summary').textContent).not.toBe(initialText)
    })
  })
})
