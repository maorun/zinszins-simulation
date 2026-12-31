import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { FormConfigurationSections } from './FormConfigurationSections'
import type { OtherIncomeSource } from '@domain/other-income'

describe('FormConfigurationSections', () => {
  const mockOnUpdate = vi.fn()

  const createMockSource = (overrides?: Partial<OtherIncomeSource>): OtherIncomeSource => ({
    id: 'test-source',
    name: 'Test Source',
    type: 'rental',
    monthlyAmount: 1000,
    amountType: 'gross',
    taxRate: 30,
    startYear: 2025,
    endYear: null,
    inflationRate: 2,
    enabled: true,
    notes: '',
    ...overrides,
  })

  it('renders AmountTypeSection when not Kindergeld', () => {
    const source = createMockSource({ type: 'rental' })
    render(
      <FormConfigurationSections
        editingSource={source}
        monthlyAmountId="test-id"
        currentYear={2025}
        isKindergeld={false}
        isElterngeld={false}
        isBURente={false}
        isRental={true}
        isKapitallebensversicherung={false}
        isPflegezusatzversicherung={false}
        isRisikolebensversicherung={false}
        isGrossIncome={true}
        isDepotAufKind={false}
        onUpdate={mockOnUpdate}
      />,
    )

    expect(screen.getByText('Brutto')).toBeInTheDocument()
  })

  it('hides AmountTypeSection for Kindergeld', () => {
    const source = createMockSource({ type: 'kindergeld', amountType: 'net' })
    render(
      <FormConfigurationSections
        editingSource={source}
        monthlyAmountId="test-id"
        currentYear={2025}
        isKindergeld={true}
        isElterngeld={false}
        isBURente={false}
        isRental={false}
        isKapitallebensversicherung={false}
        isPflegezusatzversicherung={false}
        isRisikolebensversicherung={false}
        isGrossIncome={false}
        isDepotAufKind={false}
        onUpdate={mockOnUpdate}
      />,
    )

    expect(screen.queryByText('Brutto')).not.toBeInTheDocument()
  })

  it('renders TaxRateSection when gross income', () => {
    const source = createMockSource({ amountType: 'gross', taxRate: 30 })
    render(
      <FormConfigurationSections
        editingSource={source}
        monthlyAmountId="test-id"
        currentYear={2025}
        isKindergeld={false}
        isElterngeld={false}
        isBURente={false}
        isRental={false}
        isKapitallebensversicherung={false}
        isPflegezusatzversicherung={false}
        isRisikolebensversicherung={false}
        isGrossIncome={true}
        isDepotAufKind={false}
        onUpdate={mockOnUpdate}
      />,
    )

    expect(screen.getByText(/Steuersatz/)).toBeInTheDocument()
  })

  it('hides TaxRateSection for net income', () => {
    const source = createMockSource({ amountType: 'net', taxRate: 0 })
    render(
      <FormConfigurationSections
        editingSource={source}
        monthlyAmountId="test-id"
        currentYear={2025}
        isKindergeld={false}
        isElterngeld={false}
        isBURente={false}
        isRental={false}
        isKapitallebensversicherung={false}
        isPflegezusatzversicherung={false}
        isRisikolebensversicherung={false}
        isGrossIncome={false}
        isDepotAufKind={false}
        onUpdate={mockOnUpdate}
      />,
    )

    expect(screen.queryByText(/Steuersatz/)).not.toBeInTheDocument()
  })

  it('renders RealEstateConfigSection for rental income', () => {
    const source = createMockSource({
      type: 'rental',
      realEstateConfig: {
        maintenanceCostPercent: 10,
        vacancyRatePercent: 5,
        propertyAppreciationRate: 2,
        propertyValue: 200000,
        monthlyMortgagePayment: 1000,
        includeAppreciation: true,
      },
    })
    render(
      <FormConfigurationSections
        editingSource={source}
        monthlyAmountId="test-id"
        currentYear={2025}
        isKindergeld={false}
        isElterngeld={false}
        isBURente={false}
        isRental={true}
        isKapitallebensversicherung={false}
        isPflegezusatzversicherung={false}
        isRisikolebensversicherung={false}
        isGrossIncome={true}
        isDepotAufKind={false}
        onUpdate={mockOnUpdate}
      />,
    )

    expect(screen.getByText(/Immobilien-spezifische Einstellungen/)).toBeInTheDocument()
  })

  it('hides RealEstateConfigSection for non-rental income', () => {
    const source = createMockSource({ type: 'pension' })
    render(
      <FormConfigurationSections
        editingSource={source}
        monthlyAmountId="test-id"
        currentYear={2025}
        isKindergeld={false}
        isElterngeld={false}
        isBURente={false}
        isRental={false}
        isKapitallebensversicherung={false}
        isPflegezusatzversicherung={false}
        isRisikolebensversicherung={false}
        isGrossIncome={true}
        isDepotAufKind={false}
        onUpdate={mockOnUpdate}
      />,
    )

    expect(screen.queryByText(/Immobilien-spezifische Einstellungen/)).not.toBeInTheDocument()
  })

  it('renders KindergeldConfigSection for Kindergeld income', () => {
    const source = createMockSource({
      type: 'kindergeld',
      kindergeldConfig: {
        numberOfChildren: 2,
        childBirthYear: 2018,
        inEducation: false,
        childOrderNumber: 1,
      },
    })
    render(
      <FormConfigurationSections
        editingSource={source}
        monthlyAmountId="test-id"
        currentYear={2025}
        isKindergeld={true}
        isElterngeld={false}
        isBURente={false}
        isRental={false}
        isKapitallebensversicherung={false}
        isPflegezusatzversicherung={false}
        isRisikolebensversicherung={false}
        isGrossIncome={false}
        isDepotAufKind={false}
        onUpdate={mockOnUpdate}
      />,
    )

    expect(screen.getByText(/Kindergeld-spezifische Einstellungen/)).toBeInTheDocument()
  })

  it('hides KindergeldConfigSection for non-Kindergeld income', () => {
    const source = createMockSource({ type: 'rental' })
    render(
      <FormConfigurationSections
        editingSource={source}
        monthlyAmountId="test-id"
        currentYear={2025}
        isKindergeld={false}
        isElterngeld={false}
        isBURente={false}
        isRental={true}
        isKapitallebensversicherung={false}
        isPflegezusatzversicherung={false}
        isRisikolebensversicherung={false}
        isGrossIncome={true}
        isDepotAufKind={false}
        onUpdate={mockOnUpdate}
      />,
    )

    expect(screen.queryByText(/Kindergeld-spezifische Einstellungen/)).not.toBeInTheDocument()
  })

  it('renders the Versorgungsbezug card for a Versorgungsbezug source', () => {
    const source = createMockSource({
      type: 'versorgungsbezug',
      monthlyAmount: 3000,
      versorgungsbezugConfig: { firstPaymentYear: 2026 },
    })
    render(
      <FormConfigurationSections
        editingSource={source}
        monthlyAmountId="test-id"
        currentYear={2026}
        isKindergeld={false}
        isElterngeld={false}
        isBURente={false}
        isRental={false}
        isKapitallebensversicherung={false}
        isPflegezusatzversicherung={false}
        isRisikolebensversicherung={false}
        isGrossIncome={true}
        isDepotAufKind={false}
        onUpdate={mockOnUpdate}
      />,
    )

    expect(screen.getByText(/Versorgungsbezug \(Beamtenpension\)/)).toBeInTheDocument()
    expect(screen.getByTestId('versorgungsbezug-freibetrag')).toHaveTextContent('840')
  })

  it('hides the Versorgungsbezug card for other income types', () => {
    const source = createMockSource({ type: 'rental' })
    render(
      <FormConfigurationSections
        editingSource={source}
        monthlyAmountId="test-id"
        currentYear={2026}
        isKindergeld={false}
        isElterngeld={false}
        isBURente={false}
        isRental={true}
        isKapitallebensversicherung={false}
        isPflegezusatzversicherung={false}
        isRisikolebensversicherung={false}
        isGrossIncome={true}
        isDepotAufKind={false}
        onUpdate={mockOnUpdate}
      />,
    )

    expect(screen.queryByTestId('versorgungsbezug-freibetrag')).not.toBeInTheDocument()
  })

  describe('survivor pension', () => {
    const survivorSource = (overrides?: Partial<OtherIncomeSource>) =>
      createMockSource({
        type: 'survivor_pension',
        monthlyAmount: 1100,
        startYear: 2030,
        inflationRate: 0,
        survivorPensionConfig: {
          partnerMonthlyPension: 2000,
          partnerPensionStartYear: 2015,
          ownNetMonthlyIncome: 0,
          numberOfChildren: 0,
        },
        ...overrides,
      })

    const renderSections = (source: OtherIncomeSource, onUpdate = mockOnUpdate) =>
      render(
        <FormConfigurationSections
          editingSource={source}
          monthlyAmountId="test-id"
          currentYear={2030}
          isKindergeld={false}
          isElterngeld={false}
          isBURente={false}
          isRental={false}
          isKapitallebensversicherung={false}
          isPflegezusatzversicherung={false}
          isRisikolebensversicherung={false}
          isGrossIncome={source.amountType === 'gross'}
          isDepotAufKind={false}
          onUpdate={onUpdate}
        />,
      )

    it('renders the survivor pension card for a survivor pension source', () => {
      renderSections(survivorSource())
      expect(screen.getByText(/Hinterbliebenenrente \(Witwenrente\)/)).toBeInTheDocument()
      expect(screen.getByTestId('survivor-pension-monthly')).toBeInTheDocument()
    })

    it('shows a hint instead of the card for a net survivor pension source', () => {
      renderSections(survivorSource({ amountType: 'net' }))
      expect(screen.queryByTestId('survivor-pension-monthly')).not.toBeInTheDocument()
      expect(screen.getByText(/nur für Bruttobeträge berechnet/)).toBeInTheDocument()
    })

    it('locks the monthly amount field of a gross survivor pension source', () => {
      renderSections(survivorSource())
      expect(screen.getByLabelText(/Monatlicher Betrag/)).toBeDisabled()
    })

    it('keeps the monthly amount field editable for a survivor pension source without a config', () => {
      renderSections(survivorSource({ survivorPensionConfig: undefined }))
      expect(screen.getByLabelText(/Monatlicher Betrag/)).toBeEnabled()
    })

    it('keeps the monthly amount field of a net survivor pension source editable', () => {
      renderSections(survivorSource({ amountType: 'net' }))
      expect(screen.getByLabelText(/Monatlicher Betrag/)).toBeEnabled()
    })

    it('hides the survivor pension card for other income types', () => {
      renderSections(createMockSource({ type: 'rental' }))
      expect(screen.queryByTestId('survivor-pension-monthly')).not.toBeInTheDocument()
    })

    it('syncs the monthly amount of the source when the card changes', () => {
      const onUpdate = vi.fn()
      renderSections(survivorSource(), onUpdate)
      fireEvent.change(screen.getByLabelText(/Bruttorente des Partners/i), { target: { value: '3000' } })
      const updated = onUpdate.mock.lastCall?.[0] as OtherIncomeSource
      expect(updated.survivorPensionConfig?.partnerMonthlyPension).toBe(3000)
      expect(updated.monthlyAmount).toBeCloseTo(1650, 2)
    })
  })
})
