/**
 * Cash flow statement
 *
 * Builds a yearly statement of the money flows of the portfolio from the
 * simulation results. The calculation is deterministic and uses only values
 * that the simulation already produced (German tax law only).
 *
 * The flows of the portfolio always add up to the change of the capital:
 *   einzahlungen + ertraege + steuern + entnahmen = endkapital - openingCapital
 * `steuern` and `entnahmen` are negative numbers. `ertraege` are the gains
 * before tax. The tax is paid from the portfolio, so `ertraege` is the net
 * change from performance (`zinsen`) plus the tax of the year.
 *
 * `sonstigeEinnahmen` (statutory pension and other income) flow outside the
 * portfolio. They are shown for information and are not part of the balance.
 */
import type { SimulationResult } from '@domain/types/simulation'
import type { WithdrawalResult, WithdrawalResultElement } from '@domain/withdrawal'

/** Input values of one year, independent of the simulation phase */
export interface CashFlowInput {
  year: number
  /** Capital at the end of the previous year (first year: opening capital) */
  openingCapital: number
  endkapital: number
  einzahlungen: number
  /** Net change from performance after costs and tax (zinsen) */
  zinsen: number
  /** Paid tax of the year, as a positive number */
  steuer: number
  /** Withdrawal of the year, as a positive number */
  entnahme: number
  sonstigeEinnahmen: number
}

/** One year of the cash flow statement */
export interface CashFlowYear {
  year: number
  openingCapital: number
  endkapital: number
  einzahlungen: number
  ertraege: number
  /** Negative number */
  steuern: number
  /** Negative number */
  entnahmen: number
  /** Flow outside the portfolio, not part of the balance */
  sonstigeEinnahmen: number
  /** Sum of all portfolio flows of the year */
  saldo: number
  /** Running sum of `saldo` from the first year */
  kumuliert: number
  /** True when the balance of the year is negative */
  isShortfall: boolean
}

/**
 * Tolerance against floating point noise, in euro.
 * A balance between -0.005 and 0 is not a shortfall.
 */
const SHORTFALL_TOLERANCE = 0.005

/**
 * Build the cash flow statement from the input values of each year.
 * The result is sorted by year.
 */
export function buildCashFlowStatement(inputs: CashFlowInput[]): CashFlowYear[] {
  const sorted = [...inputs].sort((a, b) => a.year - b.year)
  let kumuliert = 0

  return sorted.map(input => {
    const steuern = -input.steuer
    const entnahmen = -input.entnahme
    const ertraege = input.zinsen + input.steuer
    const saldo = input.einzahlungen + ertraege + steuern + entnahmen
    kumuliert += saldo

    return {
      year: input.year,
      openingCapital: input.openingCapital,
      endkapital: input.endkapital,
      einzahlungen: input.einzahlungen,
      ertraege,
      steuern,
      entnahmen,
      sonstigeEinnahmen: input.sonstigeEinnahmen,
      saldo,
      kumuliert,
      isShortfall: saldo < -SHORTFALL_TOLERANCE,
    }
  })
}

/** Replace a missing or non-finite value with zero */
function finiteOrZero(value: number | undefined): number {
  return Number.isFinite(value) ? (value as number) : 0
}

function sortedYears(data: Record<number, unknown>): number[] {
  return Object.keys(data)
    .map(Number)
    .sort((a, b) => a - b)
}

/**
 * Cash flow statement of the savings phase.
 * A deposit is the part of the starting capital that is not the end capital
 * of the previous year. The first year starts without capital.
 */
export function buildSavingsCashFlow(simulationData: SimulationResult): CashFlowYear[] {
  const years = sortedYears(simulationData)
  const inputs = years.map((year, index) => {
    const data = simulationData[year]
    const openingCapital = index === 0 ? 0 : finiteOrZero(simulationData[years[index - 1]].endkapital)
    return {
      year,
      openingCapital,
      endkapital: finiteOrZero(data.endkapital),
      einzahlungen: finiteOrZero(data.startkapital) - openingCapital,
      zinsen: finiteOrZero(data.zinsen),
      steuer: finiteOrZero(data.bezahlteSteuer),
      entnahme: 0,
      sonstigeEinnahmen: 0,
    }
  })

  return buildCashFlowStatement(inputs)
}

/** Net statutory pension and other income of a withdrawal year */
function getExternalIncome(data: WithdrawalResultElement): number {
  const pension = data.statutoryPension?.netAnnualAmount ?? 0
  const other = data.otherIncome?.totalNetAmount ?? 0
  return pension + other
}

/**
 * Cash flow statement of the withdrawal phase.
 * A gap between the starting capital and the end capital of the previous year
 * (for example after a change of the segment) shows as `einzahlungen`.
 * The opening capital of the first year is its starting capital.
 */
export function buildWithdrawalCashFlow(withdrawalResult: WithdrawalResult): CashFlowYear[] {
  const years = sortedYears(withdrawalResult)
  const inputs = years.map((year, index) => {
    const data = withdrawalResult[year]
    const openingCapital =
      index === 0 ? finiteOrZero(data.startkapital) : finiteOrZero(withdrawalResult[years[index - 1]].endkapital)
    return {
      year,
      openingCapital,
      endkapital: finiteOrZero(data.endkapital),
      einzahlungen: finiteOrZero(data.startkapital) - openingCapital,
      zinsen: finiteOrZero(data.zinsen),
      steuer: finiteOrZero(data.bezahlteSteuer),
      entnahme: finiteOrZero(data.entnahme),
      sonstigeEinnahmen: getExternalIncome(data),
    }
  })

  return buildCashFlowStatement(inputs)
}

/** Years with a negative balance */
export function getShortfallYears(statement: CashFlowYear[]): number[] {
  return statement.filter(entry => entry.isShortfall).map(entry => entry.year)
}
