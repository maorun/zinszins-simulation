import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { PurchasingPowerCard } from './PurchasingPowerCard'

describe('PurchasingPowerCard', () => {
  it('renders the purchasing power summary and decade breakdown', () => {
    render(<PurchasingPowerCard />)

    expect(screen.getByText('Kaufkraft-Zeitverlauf (Nominal vs. Real)')).toBeInTheDocument()
    expect(screen.getByText('Nominalkapital (nach 30 Jahren)')).toBeInTheDocument()
    expect(screen.getByText('Reale Kaufkraft (heutige €)')).toBeInTheDocument()
    expect(screen.getByText('Kumulierter Kaufkraftverlust')).toBeInTheDocument()

    expect(screen.getByText('Jahr 10')).toBeInTheDocument()
    expect(screen.getByText('Jahr 20')).toBeInTheDocument()
    expect(screen.getByText('Jahr 30')).toBeInTheDocument()
  })

  it('updates summary and milestones when inputs change', () => {
    render(<PurchasingPowerCard />)

    const inflationInput = screen.getByLabelText('Inflation (% p.a.)')
    fireEvent.change(inflationInput, { target: { value: '0' } })

    expect(screen.getAllByText(/\(0\.0%\)/).length).toBeGreaterThan(0)

    const horizonInput = screen.getByLabelText('Anlagehorizont (Jahre)')
    fireEvent.change(horizonInput, { target: { value: '45' } })

    expect(screen.getByText('Nominalkapital (nach 45 Jahren)')).toBeInTheDocument()
    expect(screen.getByText('Jahr 40')).toBeInTheDocument()
    expect(screen.getByText('Jahr 45')).toBeInTheDocument()
  })
})
