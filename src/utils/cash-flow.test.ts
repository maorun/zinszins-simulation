import { describe, it, expect } from 'vitest'
import {
  buildCashFlowStatement,
  buildSavingsCashFlow,
  buildWithdrawalCashFlow,
  getShortfallYears,
  type CashFlowInput,
} from './cash-flow'
import { simulate } from '@domain/simulate'
import { convertSparplanElementsToSimulationResult } from './chart-data-converter'
import type { SimulationResult } from '@domain/types/simulation'
import type { SparplanElement } from '@domain/types/sparplan'
import type { WithdrawalResult } from '@domain/withdrawal'

const savingsData: SimulationResult = {
  2023: {
    startkapital: 10000,
    endkapital: 10350,
    zinsen: 350,
    bezahlteSteuer: 150,
    vorabpauschale: 0,
    vorabpauschaleAccumulated: 0,
    genutzterFreibetrag: 0,
  },
  2024: {
    startkapital: 22350,
    endkapital: 23400,
    zinsen: 1050,
    bezahlteSteuer: 360,
    vorabpauschale: 0,
    vorabpauschaleAccumulated: 0,
    genutzterFreibetrag: 0,
  },
}

describe('cash-flow', () => {
  describe('buildSavingsCashFlow', () => {
    it('sums all flows of a year to the change of the capital', () => {
      const statement = buildSavingsCashFlow(savingsData)

      expect(statement).toHaveLength(2)
      for (const entry of statement) {
        const flows = entry.einzahlungen + entry.ertraege + entry.steuern + entry.entnahmen
        expect(flows).toBeCloseTo(entry.endkapital - entry.openingCapital, 6)
        expect(entry.saldo).toBeCloseTo(entry.endkapital - entry.openingCapital, 6)
      }
    })

    it('separates deposits, gains before tax and taxes', () => {
      const [first, second] = buildSavingsCashFlow(savingsData)

      expect(first.einzahlungen).toBe(10000)
      expect(first.ertraege).toBe(500)
      expect(first.steuern).toBe(-150)
      expect(second.einzahlungen).toBe(12000)
      expect(second.ertraege).toBe(1410)
    })

    it('accumulates the balance over the years', () => {
      const statement = buildSavingsCashFlow(savingsData)

      expect(statement[0].kumuliert).toBe(10350)
      expect(statement[1].kumuliert).toBeCloseTo(23400, 6)
      expect(statement[1].kumuliert).toBeCloseTo(statement[1].endkapital, 6)
    })

    it('matches the capital change for a real simulation', () => {
      const elements: SparplanElement[] = [
        { start: new Date('2023-01-01'), type: 'sparplan', einzahlung: 12000, simulation: {} },
        { start: new Date('2024-01-01'), type: 'einmalzahlung', einzahlung: 5000, gewinn: 0, simulation: {} },
      ]
      const simulated = simulate({
        startYear: 2023,
        endYear: 2027,
        elements,
        returnConfig: { mode: 'fixed', fixedRate: 0.05 },
        steuerlast: 0.26375,
        simulationAnnual: 'yearly',
      })
      const statement = buildSavingsCashFlow(convertSparplanElementsToSimulationResult(simulated))

      expect(statement).toHaveLength(5)
      for (const entry of statement) {
        expect(entry.saldo).toBeCloseTo(entry.endkapital - entry.openingCapital, 6)
      }
      expect(statement[4].kumuliert).toBeCloseTo(statement[4].endkapital, 6)
    })

    it('returns an empty statement without data', () => {
      expect(buildSavingsCashFlow({})).toEqual([])
    })
  })

  describe('buildWithdrawalCashFlow', () => {
    const withdrawal: WithdrawalResult = {
      2040: {
        startkapital: 100000,
        entnahme: 12000,
        endkapital: 93000,
        bezahlteSteuer: 500,
        genutzterFreibetrag: 0,
        zinsen: 5000,
        statutoryPension: { grossAnnualAmount: 10000, netAnnualAmount: 9000, incomeTax: 1000, taxableAmount: 10000 },
        otherIncome: { totalNetAmount: 2000, totalTaxAmount: 0, sourceCount: 1 },
      },
      2041: {
        startkapital: 93000,
        entnahme: 12000,
        endkapital: 86000,
        bezahlteSteuer: 400,
        genutzterFreibetrag: 0,
        zinsen: 5000,
      },
    }

    it('sums all flows of a year to the change of the capital', () => {
      const statement = buildWithdrawalCashFlow(withdrawal)

      for (const entry of statement) {
        expect(entry.saldo).toBeCloseTo(entry.endkapital - entry.openingCapital, 6)
      }
      expect(statement[0].entnahmen).toBe(-12000)
      expect(statement[0].steuern).toBe(-500)
    })

    it('keeps the identity when the starting capital differs from the previous end capital', () => {
      const gap: WithdrawalResult = {
        2040: { ...withdrawal[2040] },
        2041: { ...withdrawal[2041], startkapital: 95000, endkapital: 88000 },
      }
      const statement = buildWithdrawalCashFlow(gap)

      expect(statement[1].einzahlungen).toBe(2000)
      expect(statement[1].saldo).toBeCloseTo(statement[1].endkapital - statement[1].openingCapital, 6)
    })

    it('treats a non-finite value as zero', () => {
      const broken: WithdrawalResult = {
        2040: { ...withdrawal[2040], zinsen: Number.NaN },
        2041: withdrawal[2041],
      }
      const statement = buildWithdrawalCashFlow(broken)

      expect(statement[0].ertraege).toBe(500)
      expect(statement[0].saldo).toBe(-12000)
      expect(Number.isFinite(statement[1].kumuliert)).toBe(true)
    })

    it('treats a non-finite capital as zero in both phases', () => {
      const savings = buildSavingsCashFlow({
        2023: { ...savingsData[2023], endkapital: Number.NaN },
        2024: savingsData[2024],
      })
      const withdrawalStatement = buildWithdrawalCashFlow({
        2040: { startkapital: Number.NaN, entnahme: 0, endkapital: Number.NaN, bezahlteSteuer: 0, genutzterFreibetrag: 0, zinsen: 0 },
      })

      expect(savings.every(entry => Number.isFinite(entry.kumuliert))).toBe(true)
      expect(withdrawalStatement[0].saldo).toBe(0)
    })

    it('shows pension and other income outside of the balance', () => {
      const [first, second] = buildWithdrawalCashFlow(withdrawal)

      expect(first.sonstigeEinnahmen).toBe(11000)
      expect(second.sonstigeEinnahmen).toBe(0)
      expect(first.saldo).toBeCloseTo(-7000, 6)
    })
  })

  describe('shortfall marker', () => {
    const base: CashFlowInput = {
      year: 2030,
      openingCapital: 1000,
      endkapital: 1000,
      einzahlungen: 0,
      zinsen: 0,
      steuer: 0,
      entnahme: 0,
      sonstigeEinnahmen: 0,
    }

    it('marks only years with a negative balance', () => {
      const statement = buildCashFlowStatement([
        { ...base, year: 2031, endkapital: 900, zinsen: 100, entnahme: 200 },
        { ...base, year: 2030, endkapital: 1100, zinsen: 100 },
      ])

      expect(statement.map(e => e.year)).toEqual([2030, 2031])
      expect(getShortfallYears(statement)).toEqual([2031])
    })

    it('applies the tolerance against rounding noise', () => {
      const noise = buildCashFlowStatement([{ ...base, endkapital: 1000, zinsen: -0.004 }])
      const real = buildCashFlowStatement([{ ...base, endkapital: 1000, zinsen: -0.01 }])

      expect(getShortfallYears(noise)).toEqual([])
      expect(getShortfallYears(real)).toEqual([2030])
    })

    it('does not mark a balance of zero', () => {
      expect(getShortfallYears(buildCashFlowStatement([base]))).toEqual([])
    })
  })
})
