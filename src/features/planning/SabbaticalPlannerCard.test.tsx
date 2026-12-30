import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SabbaticalPlannerCard } from './SabbaticalPlannerCard'

describe('SabbaticalPlannerCard', () => {
  it('renders the collapsible card header', () => {
    render(<SabbaticalPlannerCard />)
    expect(screen.getByText(/Sabbatical- & Auszeit-Planer/i)).toBeInTheDocument()
  })

  it('expands to show the sabbatical form and summary', async () => {
    const user = userEvent.setup()
    render(<SabbaticalPlannerCard />)

    await user.click(screen.getByText(/Sabbatical- & Auszeit-Planer/i))

    await waitFor(() => {
      expect(screen.getByLabelText(/Startkapital/i)).toBeInTheDocument()
      expect(screen.getByLabelText(/Monatliche Sparrate/i)).toBeInTheDocument()
      expect(screen.getByLabelText(/Sabbatical-Dauer/i)).toBeInTheDocument()
      expect(screen.getByLabelText(/GKV-Mindestbeitrag/i)).toBeInTheDocument()
      expect(screen.getByTestId('sabbatical-summary')).toBeInTheDocument()
      expect(screen.getByText(/Endkapital ohne Sabbatical/i)).toBeInTheDocument()
      expect(screen.getByText(/Kapitallücke \(Differenz\)/i)).toBeInTheDocument()
    })
  })

  it('updates summary metrics when sabbatical duration or GKV contribution changes', async () => {
    const user = userEvent.setup()
    render(<SabbaticalPlannerCard />)

    await user.click(screen.getByText(/Sabbatical- & Auszeit-Planer/i))

    const durationInput = await screen.findByLabelText(/Sabbatical-Dauer/i)
    const summaryBefore = screen.getByTestId('sabbatical-summary').textContent

    fireEvent.change(durationInput, { target: { value: '0' } })

    await waitFor(() => {
      const summaryAfter = screen.getByTestId('sabbatical-summary').textContent
      expect(summaryAfter).not.toBe(summaryBefore)
      expect(summaryAfter).toContain('0,00 EP')
    })

    const gkvInput = screen.getByLabelText(/GKV-Mindestbeitrag/i)
    fireEvent.change(durationInput, { target: { value: '10' } })
    fireEvent.change(gkvInput, { target: { value: '300' } })

    await waitFor(() => {
      const summaryWithGkv = screen.getByTestId('sabbatical-summary').textContent
      expect(summaryWithGkv).toContain('3.000,00')
    })
  })
})
