import type { ChangeEvent } from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import { ArbeitnehmersparzulageFields } from './ArbeitnehmersparzulageFields'
import { SimulationAnnual } from '@domain/types/simulation'

describe('ArbeitnehmersparzulageFields', () => {
  const noopNumberChange = (
    e: ChangeEvent<HTMLInputElement>,
    callback: (value: string) => void,
  ) => {
    callback(e.target.value)
  }

  it('shows 80,00 € annual bonus for 400 € VL below the single income limit', () => {
    render(
      <ArbeitnehmersparzulageFields
        values={{ vlAmount: '400', vlTaxableIncome: '35000', vlPlanningMode: 'individual' }}
        simulationAnnual={SimulationAnnual.yearly}
        onValueChange={vi.fn()}
        handleNumberChange={noopNumberChange}
      />,
    )

    const preview = screen.getByTestId('arbeitnehmersparzulage-preview')
    expect(preview).toHaveTextContent('80,00 € / Jahr')
    expect(preview).toHaveTextContent('40.000 € zvE eingehalten')
  })

  it('shows 0,00 € bonus above the single income limit', () => {
    render(
      <ArbeitnehmersparzulageFields
        values={{ vlAmount: '400', vlTaxableIncome: '45000', vlPlanningMode: 'individual' }}
        simulationAnnual={SimulationAnnual.yearly}
        onValueChange={vi.fn()}
        handleNumberChange={noopNumberChange}
      />,
    )

    const preview = screen.getByTestId('arbeitnehmersparzulage-preview')
    expect(preview).toHaveTextContent('0,00 € / Jahr')
    expect(preview).toHaveTextContent('Einkommensgrenze von 40.000 € zvE überschritten')
  })

  it('applies 80,000 € income limit in couple mode', () => {
    render(
      <ArbeitnehmersparzulageFields
        values={{ vlAmount: '400', vlTaxableIncome: '65000', vlPlanningMode: 'couple' }}
        simulationAnnual={SimulationAnnual.yearly}
        onValueChange={vi.fn()}
        handleNumberChange={noopNumberChange}
      />,
    )

    const preview = screen.getByTestId('arbeitnehmersparzulage-preview')
    expect(preview).toHaveTextContent('80,00 € / Jahr')
    expect(preview).toHaveTextContent('80.000 € zvE eingehalten')
  })

  it('handles monthly VL input in monthly simulation mode', () => {
    render(
      <ArbeitnehmersparzulageFields
        values={{ vlAmount: '35', vlTaxableIncome: '30000', vlPlanningMode: 'individual' }}
        simulationAnnual={SimulationAnnual.monthly}
        onValueChange={vi.fn()}
        handleNumberChange={noopNumberChange}
      />,
    )

    expect(screen.getByLabelText('VL-Betrag je Monat (€)')).toBeInTheDocument()
    const preview = screen.getByTestId('arbeitnehmersparzulage-preview')
    // 35 * 12 = 420 € -> capped at 400 € -> 80,00 € bonus
    expect(preview).toHaveTextContent('80,00 € / Jahr')
  })

  it('calls onValueChange when VL amount, income, or planning mode changes', () => {
    const onValueChange = vi.fn()
    render(
      <ArbeitnehmersparzulageFields
        values={{ vlAmount: '', vlTaxableIncome: '', vlPlanningMode: 'individual' }}
        simulationAnnual={SimulationAnnual.yearly}
        onValueChange={onValueChange}
        handleNumberChange={noopNumberChange}
      />,
    )

    fireEvent.change(screen.getByLabelText('VL-Betrag je Jahr (€)'), { target: { value: '400' } })
    expect(onValueChange).toHaveBeenCalledWith({
      vlAmount: '400',
      vlTaxableIncome: '',
      vlPlanningMode: 'individual',
    })

    fireEvent.change(screen.getByLabelText('Zu versteuerndes Einkommen (zvE, €)'), { target: { value: '35000' } })
    expect(onValueChange).toHaveBeenCalledWith({
      vlAmount: '',
      vlTaxableIncome: '35000',
      vlPlanningMode: 'individual',
    })

    fireEvent.change(screen.getByLabelText('Veranlagung (Einkommensgrenze)'), { target: { value: 'couple' } })
    expect(onValueChange).toHaveBeenCalledWith({
      vlAmount: '',
      vlTaxableIncome: '',
      vlPlanningMode: 'couple',
    })
  })
})
