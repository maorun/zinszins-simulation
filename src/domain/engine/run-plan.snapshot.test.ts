import { describe, it, expect } from 'vitest'
import { createPlanConfig, runPlan } from './run-plan'
import { createFallbackWithdrawalConfiguration } from './withdrawal-params'

const YEAR_TODAY = 2024

describe('runPlan predefined scenarios snapshot', () => {
  it('matches snapshot for scenario 1: 4% rule with inflation and statutory pension', () => {
    const baseWithdrawal = createFallbackWithdrawalConfiguration(5)
    const config = createPlanConfig({
      startEnd: [2035, 2050],
      endOfLife: 2050,
      rendite: 5,
      steuerlast: 26.375,
      teilfreistellungsquote: 30,
      freibetragPerYear: { 2024: 2000, 2035: 2000 },
      sparplan: [{ id: 1, start: new Date('2024-01-01'), end: new Date('2034-12-31'), einzahlung: 18000 }],
      simulationAnnual: 'yearly',
      statutoryPensionConfig: {
        enabled: true,
        startYear: 2035,
        monthlyAmount: 1600,
        annualIncreaseRate: 1.5,
        taxablePercentage: 80,
        retirementAge: 67,
      },
      withdrawal: {
        ...baseWithdrawal,
        formValue: {
          ...baseWithdrawal.formValue,
          strategie: '4prozent',
          rendite: 5,
          inflationAktiv: true,
          inflationsrate: 2,
          withdrawalFrequency: 'monthly',
        },
      },
    })

    const result = runPlan(config, { yearToday: YEAR_TODAY })
    expect(result).toMatchSnapshot()
  })

  it('matches snapshot for scenario 2: bucket strategy with dynamic sub-strategy and health care insurance', () => {
    const baseWithdrawal = createFallbackWithdrawalConfiguration(6)
    const config = createPlanConfig({
      startEnd: [2035, 2050],
      endOfLife: 2050,
      rendite: 6,
      steuerlast: 26.375,
      teilfreistellungsquote: 30,
      freibetragPerYear: { 2024: 2000 },
      guenstigerPruefungAktiv: true,
      personalTaxRate: 20,
      birthYear: 1968,
      sparplan: [{ id: 1, start: new Date('2024-01-01'), end: new Date('2034-12-31'), einzahlung: 24000 }],
      simulationAnnual: 'yearly',
      withdrawal: {
        ...baseWithdrawal,
        formValue: {
          ...baseWithdrawal.formValue,
          strategie: 'bucket_strategie',
          rendite: 5,
          healthCareInsuranceConfig: {
            enabled: true,
            insuranceType: 'statutory',
            includeEmployerContribution: false,
            statutoryHealthInsuranceRate: 14.6,
            statutoryCareInsuranceRate: 3.4,
            statutoryMinimumIncomeBase: 14000,
            statutoryMaximumIncomeBase: 62100,
            privateHealthInsuranceMonthly: 0,
            privateCareInsuranceMonthly: 0,
            privateInsuranceInflationRate: 2,
            retirementStartYear: 2035,
            additionalCareInsuranceForChildless: false,
            additionalCareInsuranceAge: 23,
            planningMode: 'individual',
          },
          bucketConfig: {
            initialCashCushion: 30000,
            refillThreshold: 5000,
            refillPercentage: 0.5,
            baseWithdrawalRate: 0.04,
            subStrategy: 'dynamisch',
            dynamischBasisrate: 4,
            dynamischObereSchwell: 8,
            dynamischObereAnpassung: 5,
            dynamischUntereSchwell: 2,
            dynamischUntereAnpassung: -5,
          },
        },
      },
    })

    const result = runPlan(config, { yearToday: YEAR_TODAY })
    expect(result).toMatchSnapshot()
  })

  it('matches snapshot for scenario 3: segmented withdrawal with Kirchensteuer', () => {
    const baseWithdrawal = createFallbackWithdrawalConfiguration(5.5)
    const config = createPlanConfig({
      startEnd: [2035, 2050],
      endOfLife: 2050,
      rendite: 5.5,
      steuerlast: 26.375,
      teilfreistellungsquote: 30,
      freibetragPerYear: { 2024: 2000 },
      kirchensteuerAktiv: true,
      kirchensteuersatz: 9,
      sparplan: [{ id: 1, start: new Date('2024-01-01'), end: new Date('2034-12-31'), einzahlung: 20000 }],
      simulationAnnual: 'yearly',
      withdrawal: {
        ...baseWithdrawal,
        useSegmentedWithdrawal: true,
        withdrawalSegments: [
          {
            id: 'segment-1',
            name: 'Early Retirement',
            startYear: 2036,
            endYear: 2042,
            strategy: 'variabel_prozent',
            withdrawalFrequency: 'yearly',
            customPercentage: 0.045,
            returnConfig: { mode: 'fixed', fixedRate: 0.05 },
          },
          {
            id: 'segment-2',
            name: 'Late Retirement',
            startYear: 2043,
            endYear: 2050,
            strategy: 'monatlich_fest',
            withdrawalFrequency: 'monthly',
            monthlyConfig: { monthlyAmount: 2200 },
            returnConfig: { mode: 'fixed', fixedRate: 0.04 },
            inflationConfig: { inflationRate: 0.02 },
          },
        ],
      },
    })

    const result = runPlan(config, { yearToday: YEAR_TODAY })
    expect(result).toMatchSnapshot()
  })
})
