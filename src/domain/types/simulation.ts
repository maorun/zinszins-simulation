import type { LossAccountState, LossOffsetResult } from '../../../helpers/loss-offset-accounts'

export type VorabpauschaleDetails = {
  basiszins: number // Base interest rate for the year
  basisertrag: number // 70% of theoretical gain at base interest rate
  vorabpauschaleAmount: number // Final Vorabpauschale amount (min of basisertrag and actual gain)
  steuerVorFreibetrag: number // Tax on Vorabpauschale before allowance
  jahresgewinn: number // Actual gain for the year
  anteilImJahr: number // Fraction of year the investment was held
  // Günstigerprüfung information
  guenstigerPruefungResult?: {
    abgeltungssteuerAmount: number
    personalTaxAmount: number
    usedTaxRate: number
    isFavorable: 'abgeltungssteuer' | 'personal' | 'equal'
    explanation: string
  }
}

export type SimulationResultElement = {
  startkapital: number
  zinsen: number
  endkapital: number
  bezahlteSteuer: number
  genutzterFreibetrag: number
  vorabpauschale: number // The Vorabpauschale amount for this year
  vorabpauschaleAccumulated: number // The accumulated Vorabpauschale over all years
  vorabpauschaleDetails?: VorabpauschaleDetails // Detailed breakdown of the calculation
  terCosts?: number // TER costs for this year
  transactionCosts?: number // Transaction costs for this year
  totalCosts?: number // Total costs for this year (TER + transaction costs)
  // Inflation-adjusted values (real purchasing power)
  startkapitalReal?: number // Real value of starting capital
  zinsenReal?: number // Real value of interest/gains
  endkapitalReal?: number // Real value of ending capital
  // Loss offset tracking (Verlustverrechnungstöpfe)
  lossOffsetDetails?: LossOffsetResult // Details of loss offset for this year
  lossAccountState?: LossAccountState // Loss account state at end of year (carried forward to next year)
}

export type SimulationResult = {
  [year: number]: SimulationResultElement
}

/**
 * Enumeration of simulation calculation modes.
 * Defines whether simulations should use yearly or monthly time steps.
 * - yearly: Calculate once per year with full year assumptions
 * - monthly: Calculate month-by-month for more precise first-year calculations
 */
export const SimulationAnnual: {
  [key in SimulationAnnualType]: SimulationAnnualType
} = {
  yearly: 'yearly',
  monthly: 'monthly',
} as const

export type SimulationAnnualType = 'yearly' | 'monthly'
