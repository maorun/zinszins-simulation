import { describe, it, expect, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { ConfigurationSections } from './ConfigurationSections'

describe('ConfigurationSections', () => {
  const defaultProps = {
    planningMode: 'individual' as const,
    insuranceType: 'statutory' as const,
    includeEmployerContribution: true,
    statutoryHealthInsuranceRate: 14.6,
    statutoryCareInsuranceRate: 3.05,
    statutoryMinimumIncomeBase: 13230,
    statutoryMaximumIncomeBase: 62550,
    onIncludeEmployerContributionChange: vi.fn(),
    onStatutoryMinimumIncomeBaseChange: vi.fn(),
    onStatutoryMaximumIncomeBaseChange: vi.fn(),
    privateHealthInsuranceMonthly: 400,
    privateCareInsuranceMonthly: 100,
    privateInsuranceInflationRate: 2,
    onPrivateHealthInsuranceMonthlyChange: vi.fn(),
    onPrivateCareInsuranceMonthlyChange: vi.fn(),
    onPrivateInsuranceInflationRateChange: vi.fn(),
    additionalCareInsuranceForChildless: false,
    additionalCareInsuranceAge: 23,
    numberOfChildrenUnder25: 0,
    onAdditionalCareInsuranceForChildlessChange: vi.fn(),
    onAdditionalCareInsuranceAgeChange: vi.fn(),
    onNumberOfChildrenUnder25Change: vi.fn(),
  }

  it('renders statutory insurance config when insurance type is statutory', () => {
    render(<ConfigurationSections {...defaultProps} />)

    // Should render statutory insurance configuration
    expect(screen.getByText(/Gesetzliche Beitragssätze/)).toBeInTheDocument()
  })

  it('renders private insurance config when insurance type is private', () => {
    render(<ConfigurationSections {...defaultProps} insuranceType="private" />)

    // Should render private insurance configuration
    expect(screen.getByText(/Private Versicherungsbeiträge/)).toBeInTheDocument()
  })

  it('renders additional care insurance for individual mode', () => {
    render(<ConfigurationSections {...defaultProps} />)

    // Should render additional care insurance section
    expect(screen.getByText(/Zusätzlicher Pflegeversicherungsbeitrag für Kinderlose/)).toBeInTheDocument()
  })

  it('renders children under 25 input and Kinderabschlag hint in individual mode', () => {
    const onNumberOfChildrenUnder25Change = vi.fn()
    render(
      <ConfigurationSections
        {...defaultProps}
        numberOfChildrenUnder25={3}
        onNumberOfChildrenUnder25Change={onNumberOfChildrenUnder25Change}
      />,
    )

    const input = screen.getByLabelText(/Anzahl Kinder unter 25 Jahren/i)
    expect(input).toHaveValue(3)
    expect(screen.getByText(/Kinderabschlag: −0,50 Prozentpunkte/i)).toBeInTheDocument()

    fireEvent.change(input, { target: { value: '2' } })
    expect(onNumberOfChildrenUnder25Change).toHaveBeenCalledWith(2)
  })

  it('does not render additional care insurance for couple mode', () => {
    render(<ConfigurationSections {...defaultProps} planningMode="couple" />)

    // Should NOT render additional care insurance section in couple mode
    expect(screen.queryByText(/Zusätzlicher Pflegeversicherungsbeitrag für Kinderlose/)).not.toBeInTheDocument()
  })

  it('renders couple configuration when planning mode is couple and insurance type is statutory', () => {
    const onPerson1NumberOfChildrenUnder25Change = vi.fn()
    const onPerson2NumberOfChildrenUnder25Change = vi.fn()
    const coupleProps = {
      ...defaultProps,
      planningMode: 'couple' as const,
      person1NumberOfChildrenUnder25: 3,
      person2NumberOfChildrenUnder25: 1,
      onCoupleStrategyChange: vi.fn(),
      onFamilyInsuranceThresholdRegularChange: vi.fn(),
      onFamilyInsuranceThresholdMiniJobChange: vi.fn(),
      onPerson1NameChange: vi.fn(),
      onPerson1WithdrawalShareChange: vi.fn(),
      onPerson1OtherIncomeAnnualChange: vi.fn(),
      onPerson1AdditionalCareInsuranceForChildlessChange: vi.fn(),
      onPerson1NumberOfChildrenUnder25Change,
      onPerson2NameChange: vi.fn(),
      onPerson2WithdrawalShareChange: vi.fn(),
      onPerson2OtherIncomeAnnualChange: vi.fn(),
      onPerson2AdditionalCareInsuranceForChildlessChange: vi.fn(),
      onPerson2NumberOfChildrenUnder25Change,
    }

    render(<ConfigurationSections {...coupleProps} />)

    // Should render couple configuration
    expect(screen.getByText(/Familienversicherung für Paare/)).toBeInTheDocument()

    const childrenInputs = screen.getAllByLabelText(/Kinder unter 25 Jahren/i)
    expect(childrenInputs).toHaveLength(2)
    expect(childrenInputs[0]).toHaveValue(3)
    expect(childrenInputs[1]).toHaveValue(1)

    fireEvent.change(childrenInputs[0], { target: { value: '4' } })
    expect(onPerson1NumberOfChildrenUnder25Change).toHaveBeenCalledWith(4)

    fireEvent.change(childrenInputs[1], { target: { value: '2' } })
    expect(onPerson2NumberOfChildrenUnder25Change).toHaveBeenCalledWith(2)
  })

  it('does not render couple configuration for private insurance', () => {
    const coupleProps = {
      ...defaultProps,
      planningMode: 'couple' as const,
      insuranceType: 'private' as const,
      onCoupleStrategyChange: vi.fn(),
    }

    render(<ConfigurationSections {...coupleProps} />)

    // Should NOT render couple configuration for private insurance
    expect(screen.queryByText(/Familienversicherung für Paare/)).not.toBeInTheDocument()
  })
})
