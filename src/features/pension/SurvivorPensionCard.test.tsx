import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { SurvivorPensionCard } from './SurvivorPensionCard'
import { calculateOtherIncome, createDefaultOtherIncomeSource, type SurvivorPensionConfig } from '@domain/other-income'
import { formatCurrency } from '../../utils/currency'

const baseConfig: SurvivorPensionConfig = {
  partnerMonthlyPension: 2000,
  partnerPensionStartYear: 2015,
  ownNetMonthlyIncome: 0,
  numberOfChildren: 0,
}

describe('SurvivorPensionCard', () => {
  const baseProps = { config: baseConfig, startYear: 2030, inflationRate: 0, onChange: vi.fn() }

  it('renders the title and the legal bases', () => {
    render(<SurvivorPensionCard {...baseProps} />)
    expect(screen.getByText(/Hinterbliebenenrente \(Witwenrente\)/)).toBeInTheDocument()
    expect(screen.getByText(/Große Witwenrente nach § 46 SGB VI/)).toBeInTheDocument()
    expect(screen.getByText(/mindert sie um 40 % \(§ 97 SGB VI\)/)).toBeInTheDocument()
  })

  it('shows 55 % of the partner pension without own income', () => {
    render(<SurvivorPensionCard {...baseProps} />)
    expect(screen.getByTestId('survivor-pension-before-offset').textContent).toMatch(/^1\.100,00\s*€$/)
    expect(screen.getByTestId('survivor-pension-offset').textContent).toMatch(/^0,00\s*€$/)
    expect(screen.getByTestId('survivor-pension-monthly').textContent).toMatch(/^1\.100,00\s*€$/)
  })

  it('shows the offset with own income', () => {
    render(<SurvivorPensionCard {...baseProps} config={{ ...baseConfig, ownNetMonthlyIncome: 2000 }} />)
    // Freibetrag 1.122,53 EUR, offset 40 % of 877,47 EUR = 350,99 EUR
    expect(screen.getByTestId('survivor-pension-freibetrag')).toHaveTextContent('1.122,53')
    expect(screen.getByTestId('survivor-pension-offset')).toHaveTextContent('350,99')
    expect(screen.getByTestId('survivor-pension-monthly')).toHaveTextContent('749,01')
  })

  it('shows the same pension as the income source calculation', () => {
    const config = { ...baseConfig, ownNetMonthlyIncome: 2500, numberOfChildren: 1 }
    const source = {
      ...createDefaultOtherIncomeSource('survivor_pension'),
      startYear: 2030,
      inflationRate: -150,
      survivorPensionConfig: config,
    }
    const calculated = calculateOtherIncome({ enabled: true, sources: [source] }, 2030, 2030)
    const expected = calculated[2030].sources[0].survivorPensionDetails?.survivorPensionMonthly ?? Number.NaN

    render(<SurvivorPensionCard {...baseProps} config={config} inflationRate={-150} />)
    expect(screen.getByTestId('survivor-pension-monthly').textContent).toBe(formatCurrency(expected))
  })

  it('shows the Besteuerungsanteil of the first pension of the partner', () => {
    render(<SurvivorPensionCard {...baseProps} />)
    expect(screen.getByTestId('survivor-pension-besteuerungsanteil')).toHaveTextContent('70')
  })

  it('calls onChange when the partner pension changes', () => {
    const onChange = vi.fn()
    render(<SurvivorPensionCard {...baseProps} onChange={onChange} />)
    fireEvent.change(screen.getByLabelText(/Bruttorente des Partners/i), { target: { value: '2400' } })
    expect(onChange).toHaveBeenCalledWith({ ...baseConfig, partnerMonthlyPension: 2400 })
  })

  it('calls onChange when the own net income changes', () => {
    const onChange = vi.fn()
    render(<SurvivorPensionCard {...baseProps} onChange={onChange} />)
    fireEvent.change(screen.getByLabelText(/Eigenes Nettoeinkommen/i), { target: { value: '1500' } })
    expect(onChange).toHaveBeenCalledWith({ ...baseConfig, ownNetMonthlyIncome: 1500 })
  })

  it('calls onChange when the number of children changes', () => {
    const onChange = vi.fn()
    render(<SurvivorPensionCard {...baseProps} onChange={onChange} />)
    fireEvent.change(screen.getByLabelText(/Anzahl Kinder/i), { target: { value: '2' } })
    expect(onChange).toHaveBeenCalledWith({ ...baseConfig, numberOfChildren: 2 })
  })

  it('keeps partial keystrokes in the year field and ignores years out of range', () => {
    const onChange = vi.fn()
    render(<SurvivorPensionCard {...baseProps} onChange={onChange} />)
    const input = screen.getByLabelText(/Jahr des ersten Rentenbezugs des Partners/i)

    fireEvent.change(input, { target: { value: '2' } })
    expect(input).toHaveValue(2)
    expect(onChange).not.toHaveBeenCalled()

    fireEvent.change(input, { target: { value: '2101' } })
    expect(onChange).not.toHaveBeenCalled()

    fireEvent.change(input, { target: { value: '2010' } })
    expect(onChange).toHaveBeenLastCalledWith({ ...baseConfig, partnerPensionStartYear: 2010 })

    fireEvent.blur(input)
    expect(input).toHaveValue(2015)
  })

  it('ignores negative amounts', () => {
    const onChange = vi.fn()
    render(<SurvivorPensionCard {...baseProps} onChange={onChange} />)
    fireEvent.change(screen.getByLabelText(/Eigenes Nettoeinkommen/i), { target: { value: '-5' } })
    expect(onChange).not.toHaveBeenCalled()
  })
})
