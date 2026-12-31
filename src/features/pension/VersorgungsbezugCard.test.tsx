import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { VersorgungsbezugCard } from './VersorgungsbezugCard'

describe('VersorgungsbezugCard', () => {
  const baseProps = {
    config: { firstPaymentYear: 2026 },
    monthlyAmount: 3000,
    onChange: vi.fn(),
  }

  it('renders the title and the legal basis', () => {
    render(<VersorgungsbezugCard {...baseProps} />)
    expect(screen.getByText(/Versorgungsbezug \(Beamtenpension\)/)).toBeInTheDocument()
    expect(screen.getByText(/§ 19 Abs\. 2 EStG/)).toBeInTheDocument()
  })

  it('shows Freibetrag, Zuschlag and Pauschbetrag for a first payment in 2026', () => {
    render(<VersorgungsbezugCard {...baseProps} />)
    expect(screen.getByTestId('versorgungsbezug-percentage')).toHaveTextContent('11,2')
    expect(screen.getByTestId('versorgungsbezug-freibetrag')).toHaveTextContent('840')
    expect(screen.getByTestId('versorgungsbezug-zuschlag')).toHaveTextContent('252')
    expect(screen.getByTestId('versorgungsbezug-pauschbetrag')).toHaveTextContent('102')
    expect(screen.getByTestId('versorgungsbezug-taxable')).toHaveTextContent('34.806')
  })

  it('uses the entered first-year amount as Bemessungsgrundlage', () => {
    render(<VersorgungsbezugCard {...baseProps} config={{ firstPaymentYear: 2026, firstYearMonthlyAmount: 500 }} />)
    expect(screen.getByTestId('versorgungsbezug-freibetrag')).toHaveTextContent('672')
  })

  it('calls onChange when the first payment year changes', () => {
    const onChange = vi.fn()
    render(<VersorgungsbezugCard {...baseProps} onChange={onChange} />)
    fireEvent.change(screen.getByLabelText(/Jahr der ersten Zahlung/i), { target: { value: '2030' } })
    expect(onChange).toHaveBeenCalledWith({ firstPaymentYear: 2030 })
  })

  it('keeps partial keystrokes in the year field and ignores years out of range', () => {
    const onChange = vi.fn()
    render(<VersorgungsbezugCard {...baseProps} onChange={onChange} />)
    const input = screen.getByLabelText(/Jahr der ersten Zahlung/i)

    fireEvent.change(input, { target: { value: '2' } })
    expect(input).toHaveValue(2)
    expect(onChange).not.toHaveBeenCalled()

    fireEvent.change(input, { target: { value: '2101' } })
    expect(onChange).not.toHaveBeenCalled()

    fireEvent.change(input, { target: { value: '2030' } })
    expect(onChange).toHaveBeenLastCalledWith({ firstPaymentYear: 2030 })

    fireEvent.blur(input)
    expect(input).toHaveValue(2026)
  })

  it('calls onChange with the first-year amount and clears it when the field is empty', () => {
    const onChange = vi.fn()
    render(<VersorgungsbezugCard {...baseProps} onChange={onChange} />)
    fireEvent.change(screen.getByLabelText(/Versorgungsbezug im ersten Bezugsjahr/i), { target: { value: '2500' } })
    expect(onChange).toHaveBeenLastCalledWith({ firstPaymentYear: 2026, firstYearMonthlyAmount: 2500 })
  })

  it('clears the first-year amount when the field is emptied', () => {
    const onChange = vi.fn()
    render(
      <VersorgungsbezugCard
        {...baseProps}
        config={{ firstPaymentYear: 2026, firstYearMonthlyAmount: 2500 }}
        onChange={onChange}
      />,
    )
    fireEvent.change(screen.getByLabelText(/Versorgungsbezug im ersten Bezugsjahr/i), { target: { value: '' } })
    expect(onChange).toHaveBeenLastCalledWith({ firstPaymentYear: 2026 })
  })

  it('shows a hint that the values stay fixed in euro', () => {
    render(<VersorgungsbezugCard {...baseProps} />)
    expect(screen.getByText(/bleiben .* fest/i)).toBeInTheDocument()
  })
})
