import { describe, expect, it } from 'vitest'
import {
  calculateWohnungsbaupraemie,
  compareBausparVsEtf,
  createDefaultBausparInput,
  simulateBausparSavingsPhase,
  simulateLoanAmortization,
} from './bauspar'

describe('calculateWohnungsbaupraemie', () => {
  it('grants 10% up to 700 EUR/year for singles with taxable income <= 35,000 EUR', () => {
    const eligible = calculateWohnungsbaupraemie(1200, 'single', 35000)
    expect(eligible.eligible).toBe(true)
    expect(eligible.incomeLimit).toBe(35000)
    expect(eligible.maxEligibleAnnualSavings).toBe(700)
    expect(eligible.annualBonus).toBe(70)

    const partial = calculateWohnungsbaupraemie(500, 'single', 25000)
    expect(partial.eligible).toBe(true)
    expect(partial.annualBonus).toBe(50)
  })

  it('denies Wohnungsbauprämie for singles above 35,000 EUR taxable income', () => {
    const result = calculateWohnungsbaupraemie(1200, 'single', 35001)
    expect(result.eligible).toBe(false)
    expect(result.annualBonus).toBe(0)
  })

  it('grants 10% up to 1,400 EUR/year for married couples with taxable income <= 70,000 EUR', () => {
    const eligible = calculateWohnungsbaupraemie(2400, 'married', 70000)
    expect(eligible.eligible).toBe(true)
    expect(eligible.incomeLimit).toBe(70000)
    expect(eligible.maxEligibleAnnualSavings).toBe(1400)
    expect(eligible.annualBonus).toBe(140)
  })

  it('denies Wohnungsbauprämie for married couples above 70,000 EUR taxable income', () => {
    const result = calculateWohnungsbaupraemie(2400, 'married', 70001)
    expect(result.eligible).toBe(false)
    expect(result.annualBonus).toBe(0)
  })

  it('requires at least 50 EUR annual savings and respects includeWop flag', () => {
    expect(calculateWohnungsbaupraemie(49, 'single', 20000).eligible).toBe(false)
    expect(calculateWohnungsbaupraemie(700, 'single', 20000, false).eligible).toBe(false)
  })
})

describe('simulateBausparSavingsPhase', () => {
  it('reaches the Zuteilungsziel after deducting the closing fee and crediting WoPG', () => {
    const input = createDefaultBausparInput()
    const result = simulateBausparSavingsPhase(input)

    expect(result.allocationReached).toBe(true)
    expect(result.closingFee).toBe(1000)
    expect(result.allocationTargetAmount).toBe(45000)
    expect(result.accumulatedSavings).toBeGreaterThanOrEqual(45000)
    expect(result.totalWohnungsbaupraemie).toBeGreaterThan(0)
    expect(result.months).toBeGreaterThan(0)
    expect(result.totalInterest).toBeGreaterThan(0)
  })

  it('takes fewer months when allocation target is lower or monthly rate is higher', () => {
    const base = simulateBausparSavingsPhase(createDefaultBausparInput())
    const faster = simulateBausparSavingsPhase({
      ...createDefaultBausparInput(),
      monthlySavingsRate: 800,
    })
    const lowerTarget = simulateBausparSavingsPhase({
      ...createDefaultBausparInput(),
      allocationTargetRate: 0.4,
    })

    expect(faster.months).toBeLessThan(base.months)
    expect(lowerTarget.months).toBeLessThan(base.months)
  })

  it('handles zero monthly savings safely without reaching allocation', () => {
    const result = simulateBausparSavingsPhase({
      ...createDefaultBausparInput(),
      monthlySavingsRate: 0,
    })

    expect(result.allocationReached).toBe(false)
    expect(result.accumulatedSavings).toBe(0)
  })
})

describe('simulateLoanAmortization', () => {
  it('produces a complete amortization schedule with decreasing remaining debt', () => {
    const loan = simulateLoanAmortization(55000, 0.025, 600)

    expect(loan.paidOff).toBe(true)
    expect(loan.months).toBeGreaterThan(90)
    expect(loan.schedule).toHaveLength(loan.months)
    expect(loan.schedule[0].remainingDebt).toBeLessThan(55000)
    expect(loan.schedule[loan.schedule.length - 1].remainingDebt).toBe(0)

    const principalSum = loan.schedule.reduce((acc, entry) => acc + entry.principal, 0)
    expect(principalSum).toBeCloseTo(55000, 0)
    expect(loan.totalPayments).toBeCloseTo(55000 + loan.totalInterest, 1)
  })

  it('handles zero interest rate evenly', () => {
    const loan = simulateLoanAmortization(12000, 0, 500)

    expect(loan.paidOff).toBe(true)
    expect(loan.months).toBe(24)
    expect(loan.totalInterest).toBe(0)
    expect(loan.totalPayments).toBe(12000)
  })

  it('stops safely when monthly payment does not cover monthly interest', () => {
    const loan = simulateLoanAmortization(100000, 0.06, 400)

    expect(loan.paidOff).toBe(false)
    expect(loan.months).toBe(0)
  })
})

describe('compareBausparVsEtf', () => {
  it('compares Bausparvertrag with ETF + market mortgage using identical monthly savings', () => {
    const input = createDefaultBausparInput()
    const result = compareBausparVsEtf(input)

    expect(result.wopEligibility.eligible).toBe(true)
    expect(result.loanPhase.loanAmount).toBeCloseTo(
      input.bausparsumme - result.savingsPhase.accumulatedSavings,
      2,
    )
    expect(result.etfComparison.months).toBe(result.savingsPhase.months)
    expect(result.etfComparison.totalContributions).toBeCloseTo(result.savingsPhase.totalContributions, 2)
    expect(result.etfComparison.netValue).toBeLessThanOrEqual(result.etfComparison.grossValue)
    expect(result.bausparTotalOutflow).toBeGreaterThan(input.bausparsumme * 0.9)
  })

  it('favors Bausparvertrag when ETF return is low and market mortgage rate is high', () => {
    const result = compareBausparVsEtf({
      ...createDefaultBausparInput(),
      etfReturnRate: 0.02,
      marketMortgageRate: 0.065,
      loanInterestRate: 0.015,
    })

    expect(result.recommendedOption).toBe('bauspar')
    expect(result.netAdvantageBauspar).toBeGreaterThan(0)
  })

  it('favors ETF when ETF return is high and market mortgage rate is moderate', () => {
    const result = compareBausparVsEtf({
      ...createDefaultBausparInput(),
      etfReturnRate: 0.09,
      marketMortgageRate: 0.035,
      taxableIncome: 80000,
    })

    expect(result.wopEligibility.eligible).toBe(false)
    expect(result.recommendedOption).toBe('etf')
    expect(result.netAdvantageBauspar).toBeLessThan(0)
  })

  it('eliminates residual loan when ETF net value exceeds Bausparsumme', () => {
    const result = compareBausparVsEtf({
      ...createDefaultBausparInput(),
      bausparsumme: 50000,
      monthlySavingsRate: 600,
      allocationTargetRate: 0.5,
      etfReturnRate: 0.12,
      savingsInterestRate: 0,
      includeWohnungsbaupraemie: false,
    })

    if (result.etfComparison.netValue >= 50000) {
      expect(result.etfComparison.residualLoanAmount).toBe(0)
      expect(result.etfComparison.etfSurplus).toBeGreaterThan(0)
    } else {
      expect(result.etfComparison.residualLoanAmount).toBeGreaterThan(0)
    }
  })
})
