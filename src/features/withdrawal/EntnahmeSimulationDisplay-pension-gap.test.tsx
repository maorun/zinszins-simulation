import { fireEvent, render, screen } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import { EntnahmeSimulationDisplay } from './EntnahmeSimulationDisplay'
import { DashboardPreferencesProvider } from '../../contexts/DashboardPreferencesProvider'
import type { WithdrawalFormValue } from '~/infrastructure/storage/config-storage'

const mockWithdrawalData = {
  startingCapital: 500000,
  withdrawalArray: [
    {
      year: 2024,
      startkapital: 500000,
      entnahme: 20000,
      endkapital: 480000,
      zinsen: 25000,
      bezahlteSteuer: 3000,
      genutzterFreibetrag: 2000,
    },
  ],
  withdrawalResult: {},
  duration: 25,
}

const mockFormValue: WithdrawalFormValue = {
  strategie: '4prozent',
  rendite: 5,
  withdrawalFrequency: 'yearly',
  inflationAktiv: false,
  inflationsrate: 2,
  monatlicheBetrag: 2000,
  guardrailsAktiv: false,
  guardrailsSchwelle: 10,
  variabelProzent: 5,
  dynamischBasisrate: 4,
  dynamischObereSchwell: 8,
  dynamischObereAnpassung: 5,
  dynamischUntereSchwell: 2,
  dynamischUntereAnpassung: -5,
  rmdStartAge: 65,
  kapitalerhaltNominalReturn: 7,
  kapitalerhaltInflationRate: 2,
  steueroptimierteEntnahmeBaseWithdrawalRate: 0.04,
  steueroptimierteEntnahmeTargetTaxRate: 0.26375,
  steueroptimierteEntnahmeOptimizationMode: 'balanced' as const,
  steueroptimierteEntnahmeFreibetragUtilizationTarget: 0.85,
  steueroptimierteEntnahmeRebalanceFrequency: 'yearly' as const,
  grundfreibetragAktiv: false,
  grundfreibetragBetrag: 10908,
  einkommensteuersatz: 18,
}

const mockComparisonResults = [
  {
    strategy: {
      id: 'test1',
      name: '3% Regel',
      strategie: '3prozent' as const,
      rendite: 5,
    },
    finalCapital: 450000,
    totalWithdrawal: 300000,
    averageAnnualWithdrawal: 15000,
    duration: 20,
  },
]

vi.mock('~/features/visualization/chart/CashFlowStatement', () => ({
  CashFlowStatement: vi.fn(({ statement }) => (
    <div data-testid="cash-flow">Cash Flow {statement.length} Jahre</div>
  )),
}))

vi.mock('~/features/visualization/InteractiveChart', () => ({
  default: () => <div data-testid="interactive-chart" />,
}))

describe('EntnahmeSimulationDisplay', () => {
  describe('Pension Gap Analysis Integration', () => {
    it('should display pension gap analysis when withdrawal data includes statutory pension', () => {
      const withdrawalDataWithPension = {
        ...mockWithdrawalData,
        withdrawalResult: {
          2024: {
            startkapital: 500000,
            endkapital: 480000,
            entnahme: 20000,
            zinsen: 25000,
            bezahlteSteuer: 3000,
            genutzterFreibetrag: 2000,
            statutoryPension: {
              grossAnnualAmount: 18000,
              netAnnualAmount: 16000,
              incomeTax: 2000,
              taxableAmount: 14400,
            },
          },
          2025: {
            startkapital: 480000,
            endkapital: 460000,
            entnahme: 20000,
            zinsen: 24000,
            bezahlteSteuer: 3000,
            genutzterFreibetrag: 2000,
            statutoryPension: {
              grossAnnualAmount: 18180,
              netAnnualAmount: 16160,
              incomeTax: 2020,
              taxableAmount: 14544,
            },
          },
        },
      }

      render(
        <EntnahmeSimulationDisplay
          withdrawalData={withdrawalDataWithPension}
          formValue={mockFormValue}
          useComparisonMode={false}
          comparisonResults={[]}
          onCalculationInfoClick={() => {}}
        />,
      )

      // Check that pension gap analysis is displayed
      expect(screen.getByText('Rentenlücken-Analyse')).toBeInTheDocument()
      expect(screen.getByText('Was ist die Rentenlücke?')).toBeInTheDocument()
    })

    it('should display pension gap summary statistics', () => {
      const withdrawalDataWithPension = {
        ...mockWithdrawalData,
        withdrawalResult: {
          2024: {
            startkapital: 500000,
            endkapital: 480000,
            entnahme: 10000,
            zinsen: 25000,
            bezahlteSteuer: 3000,
            genutzterFreibetrag: 2000,
            statutoryPension: {
              grossAnnualAmount: 18000,
              netAnnualAmount: 16000,
              incomeTax: 2000,
              taxableAmount: 14400,
            },
          },
        },
      }

      render(
        <EntnahmeSimulationDisplay
          withdrawalData={withdrawalDataWithPension}
          formValue={mockFormValue}
          useComparisonMode={false}
          comparisonResults={[]}
          onCalculationInfoClick={() => {}}
        />,
      )

      // Check for summary statistics
      expect(screen.getByText('Rentenlücken-Zusammenfassung')).toBeInTheDocument()
      expect(screen.getByText('Jahre mit voller Deckung:')).toBeInTheDocument()
      expect(screen.getByText('Jahre mit Rentenlücke:')).toBeInTheDocument()
    })

    it('should not display pension gap analysis when withdrawal result is empty', () => {
      render(
        <EntnahmeSimulationDisplay
          withdrawalData={mockWithdrawalData}
          formValue={mockFormValue}
          useComparisonMode={false}
          comparisonResults={[]}
          onCalculationInfoClick={() => {}}
        />,
      )

      // Pension gap analysis should not be displayed
      expect(screen.queryByText('Rentenlücken-Analyse')).not.toBeInTheDocument()
    })

    it('should not display pension gap analysis in comparison mode', () => {
      const withdrawalDataWithPension = {
        ...mockWithdrawalData,
        withdrawalResult: {
          2024: {
            startkapital: 500000,
            endkapital: 480000,
            entnahme: 20000,
            zinsen: 25000,
            bezahlteSteuer: 3000,
            genutzterFreibetrag: 2000,
            statutoryPension: {
              grossAnnualAmount: 18000,
              netAnnualAmount: 16000,
              incomeTax: 2000,
              taxableAmount: 14400,
            },
          },
        },
      }

      render(
        <EntnahmeSimulationDisplay
          withdrawalData={withdrawalDataWithPension}
          formValue={mockFormValue}
          useComparisonMode={true}
          comparisonResults={mockComparisonResults}
          onCalculationInfoClick={() => {}}
        />,
      )

      // Pension gap analysis should not be displayed in comparison mode
      expect(screen.queryByText('Rentenlücken-Analyse')).not.toBeInTheDocument()
    })
  })

  it('shows the cash flow statement with one entry for each withdrawal year', () => {
    const withdrawalResult = {
      2024: { startkapital: 500000, entnahme: 20000, endkapital: 480000, bezahlteSteuer: 3000, genutzterFreibetrag: 0, zinsen: 3000 },
      2025: { startkapital: 480000, entnahme: 20000, endkapital: 470000, bezahlteSteuer: 2000, genutzterFreibetrag: 0, zinsen: 10000 },
    }
    render(
      <EntnahmeSimulationDisplay
        withdrawalData={{ ...mockWithdrawalData, withdrawalResult }}
        formValue={mockFormValue}
        useComparisonMode={false}
        comparisonResults={[]}
        onCalculationInfoClick={() => {}}
      />,
    )

    expect(screen.getByTestId('cash-flow')).toHaveTextContent('Cash Flow 2 Jahre')
  })

  it('allows hiding individual sections below Variablen without hiding sibling sections', () => {
    localStorage.clear()
    const withdrawalResult = {
      2024: { startkapital: 500000, entnahme: 20000, endkapital: 480000, bezahlteSteuer: 3000, genutzterFreibetrag: 0, zinsen: 3000 },
    }
    render(
      <DashboardPreferencesProvider>
        <EntnahmeSimulationDisplay
          withdrawalData={{ ...mockWithdrawalData, withdrawalResult }}
          formValue={mockFormValue}
          useComparisonMode={false}
          comparisonResults={[]}
          onCalculationInfoClick={() => {}}
        />
      </DashboardPreferencesProvider>,
    )

    expect(screen.getByText('Entnahme-Simulation')).toBeInTheDocument()
    expect(screen.getByTestId('cash-flow')).toBeInTheDocument()

    const hideSummaryBtn = screen.getByRole('button', { name: 'Entnahme-Zusammenfassung ausblenden' })
    fireEvent.click(hideSummaryBtn)

    expect(screen.queryByText('Entnahme-Simulation')).not.toBeInTheDocument()
    expect(screen.getByTestId('cash-flow')).toBeInTheDocument()
  })
})
