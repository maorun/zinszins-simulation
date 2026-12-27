import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { FollowUpFinancingCalculator } from './FollowUpFinancingCalculator'

describe('FollowUpFinancingCalculator', () => {
  it('renders collapsed/disabled by default', () => {
    render(<FollowUpFinancingCalculator />)

    expect(screen.getByText('Anschlussfinanzierung (Zinsbindung)')).toBeInTheDocument()
    expect(screen.queryByLabelText('Darlehensbetrag (€)')).not.toBeInTheDocument()
  })

  it('shows remaining debt after 10 years and new payment for 4 % follow-up rate when enabled', async () => {
    const user = userEvent.setup()
    render(<FollowUpFinancingCalculator />)

    await user.click(screen.getByRole('switch'))

    expect(screen.getByLabelText('Darlehensbetrag (€)')).toHaveValue(300000)
    expect(screen.getByLabelText('Zinsbindung (Jahre)')).toHaveValue(10)
    expect(screen.getByLabelText('Anschlusszinssatz (%)')).toHaveValue(4)

    expect(screen.getByText('Restschuld nach 10 Jahren')).toBeInTheDocument()
    expect(screen.getByText(/232\.280,63/)).toBeInTheDocument()
    expect(screen.getByText('Neue Rate (4.0 % / 20 J.)')).toBeInTheDocument()
    expect(screen.getByText(/1\.407,57/)).toBeInTheDocument()
  })

  it('recalculates when inputs change and disables follow-up rate when Zinsbindung is 0', async () => {
    const user = userEvent.setup()
    render(<FollowUpFinancingCalculator />)

    await user.click(screen.getByRole('switch'))

    const zinsbindungInput = screen.getByLabelText('Zinsbindung (Jahre)')
    await user.clear(zinsbindungInput)
    await user.type(zinsbindungInput, '0')

    expect(screen.getByLabelText('Anschlusszinssatz (%)')).toBeDisabled()
    expect(screen.getByText('Restschuld nach Zinsbindung')).toBeInTheDocument()
  })
})
