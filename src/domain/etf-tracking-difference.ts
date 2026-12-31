/**
 * ETF replication and tracking-difference (TD) net return calculator
 * including German Teilfreistellung (§ 20 InvStG) and Abgeltungsteuer (§ 32d EStG).
 */

import { DEFAULT_TAX_RATES } from './tax-constants'

export type EtfReplicationMethod = 'physical-full' | 'physical-sampled' | 'synthetic-swap'

export interface EtfTrackingDifferenceInput {
  /** Initial lump-sum investment in EUR */
  initialInvestment: number
  /** Monthly savings contribution in EUR */
  monthlyContribution: number
  /** Investment horizon in years */
  years: number
  /** Gross index return before costs (e.g. 0.07 for 7% p.a.) */
  grossIndexReturn: number
  /** Total Expense Ratio (TER) as decimal (e.g. 0.002 for 0.20% p.a.) */
  ter: number
  /** Actual Tracking Difference (index return minus ETF return, e.g. -0.001 for 0.10% outperformance or +0.0035 for 0.35% drag) */
  trackingDifference: number
  /** Replication method for informational classification */
  replicationMethod: EtfReplicationMethod
  /** German Teilfreistellung rate (0.30 equity ETF, 0.15 mixed, 0.00 bond) */
  teilfreistellungRate: number
  /** Capital gains tax rate including SolZ (default from DEFAULT_TAX_RATES.KAPITALERTRAGSTEUER) */
  capitalGainsTaxRate: number
}

export interface EtfTrackingDifferenceResult {
  years: number
  totalContributed: number
  terEffectiveAnnualReturn: number
  tdEffectiveAnnualReturn: number
  terGrossFinalCapital: number
  tdGrossFinalCapital: number
  terNetFinalCapital: number
  tdNetFinalCapital: number
  netDifference: number
  effectiveTaxRate: number
}

export function createDefaultEtfTrackingDifferenceInput(): EtfTrackingDifferenceInput {
  return {
    initialInvestment: 10_000,
    monthlyContribution: 500,
    years: 25,
    grossIndexReturn: 0.07,
    ter: 0.002,
    trackingDifference: -0.0005,
    replicationMethod: 'synthetic-swap',
    teilfreistellungRate: 0.3,
    capitalGainsTaxRate: DEFAULT_TAX_RATES.KAPITALERTRAGSTEUER,
  }
}

function clampNonNegative(value: number): number {
  return Number.isFinite(value) ? Math.max(0, value) : 0
}

function compoundMonthly(initial: number, monthly: number, annualReturn: number, years: number): number {
  const monthlyRate = Math.pow(1 + annualReturn, 1 / 12) - 1
  let balance = initial
  for (let m = 0; m < years * 12; m++) {
    balance = (balance + monthly) * (1 + monthlyRate)
  }
  return balance
}

function applyGermanExitTax(grossCapital: number, contributed: number, effectiveTaxRate: number): number {
  const gain = Math.max(0, grossCapital - contributed)
  return grossCapital - gain * effectiveTaxRate
}

export function calculateEtfTrackingDifference(input: EtfTrackingDifferenceInput): EtfTrackingDifferenceResult {
  const initial = clampNonNegative(input.initialInvestment)
  const monthly = clampNonNegative(input.monthlyContribution)
  const years = Math.max(1, Math.min(50, Math.floor(clampNonNegative(input.years))))
  const grossReturn = Number.isFinite(input.grossIndexReturn) ? input.grossIndexReturn : 0
  const ter = clampNonNegative(input.ter)
  const td = Number.isFinite(input.trackingDifference) ? input.trackingDifference : 0

  const teilfreistellung = Math.min(1, Math.max(0, Number.isFinite(input.teilfreistellungRate) ? input.teilfreistellungRate : 0.3))
  const taxRate = Math.min(0.5, clampNonNegative(input.capitalGainsTaxRate))
  const effectiveTaxRate = taxRate * (1 - teilfreistellung)

  const terEffectiveAnnualReturn = grossReturn - ter
  const tdEffectiveAnnualReturn = grossReturn - td
  const totalContributed = initial + monthly * years * 12

  const terGrossFinalCapital = compoundMonthly(initial, monthly, terEffectiveAnnualReturn, years)
  const tdGrossFinalCapital = compoundMonthly(initial, monthly, tdEffectiveAnnualReturn, years)

  const terNetFinalCapital = applyGermanExitTax(terGrossFinalCapital, totalContributed, effectiveTaxRate)
  const tdNetFinalCapital = applyGermanExitTax(tdGrossFinalCapital, totalContributed, effectiveTaxRate)

  return {
    years,
    totalContributed: Math.round(totalContributed * 100) / 100,
    terEffectiveAnnualReturn: Math.round(terEffectiveAnnualReturn * 10_000) / 10_000,
    tdEffectiveAnnualReturn: Math.round(tdEffectiveAnnualReturn * 10_000) / 10_000,
    terGrossFinalCapital: Math.round(terGrossFinalCapital * 100) / 100,
    tdGrossFinalCapital: Math.round(tdGrossFinalCapital * 100) / 100,
    terNetFinalCapital: Math.round(terNetFinalCapital * 100) / 100,
    tdNetFinalCapital: Math.round(tdNetFinalCapital * 100) / 100,
    netDifference: Math.round((tdNetFinalCapital - terNetFinalCapital) * 100) / 100,
    effectiveTaxRate: Math.round(effectiveTaxRate * 1_000_000) / 1_000_000,
  }
}
