import { DEFAULT_TAX_RATES, FREIBETRAG_CONSTANTS } from '@domain/tax-constants'
import { GERMAN_TAX_CONSTANTS, getBasiszinsForYear } from '@domain/steuer'
import { LATEST_OFFICIAL_BASISZINS_YEAR } from '@domain/tax-years'

export interface LumpSumVsDcaConfig {
  /** Total one-time capital to invest (EUR) */
  investmentAmount: number
  /** Number of monthly installments for DCA (e.g. 6 to 36) */
  phasingMonths: number
  /** Total investment horizon in years */
  horizonYears: number
  /** Expected annual portfolio return as decimal (e.g. 0.07 for 7%) */
  annualReturnRate: number
  /** Annual interest rate on uninvested cash in DCA as decimal (e.g. 0.02 for 2%) */
  cashInterestRate?: number
  /** Combined Abgeltungsteuer + SolZ rate as decimal (default 0.26375) */
  taxRate?: number
  /** Partial exemption rate (Teilfreistellung) as decimal (default 0.30 for equity ETF) */
  teilfreistellung?: number
  /** Annual Sparer-Pauschbetrag in EUR (default 2000) */
  sparerPauschbetrag?: number
  /** Annual Basiszins for Vorabpauschale as decimal */
  basiszins?: number
  /** Optional deterministic yearly return sequence (overrides annualReturnRate per year) */
  annualReturns?: number[]
}

export interface StrategyOutcome {
  grossTerminalWealth: number
  netTerminalWealth: number
  totalContributions: number
  totalCashInterest: number
  totalVorabpauschale: number
  totalTaxPaid: number
}

export interface YearlyComparisonEntry {
  year: number
  annualReturnRate: number
  lumpSumGross: number
  lumpSumNet: number
  lumpSumTaxPaid: number
  dcaGross: number
  dcaNet: number
  dcaTaxPaid: number
  dcaInvestedCapital: number
  dcaCashReserve: number
  netDifference: number
}

export interface LumpSumVsDcaResult {
  lumpSum: StrategyOutcome
  dca: StrategyOutcome
  /** lumpSum.netTerminalWealth - dca.netTerminalWealth */
  netDifference: number
  /** Percentage advantage of lump-sum over DCA based on net terminal wealth */
  percentageAdvantage: number
  advantageStrategy: 'lump-sum' | 'dca' | 'equal'
  effectivePhasingMonths: number
  yearlyBreakdown: YearlyComparisonEntry[]
}

interface NormalizedConfig {
  investmentAmount: number
  phasingMonths: number
  horizonYears: number
  annualReturnRate: number
  cashInterestRate: number
  taxRate: number
  teilfreistellung: number
  sparerPauschbetrag: number
  basiszins: number
  annualReturns?: number[]
}

interface SimulationState {
  portfolioValue: number
  cashReserve: number
  costBasis: number
  accumulatedVorabpauschale: number
  totalTaxPaid: number
  totalCashInterest: number
  totalVorabpauschale: number
}

interface YearSnapshot {
  grossValue: number
  netValue: number
  cumulativeTaxPaid: number
  investedCapital: number
  cashReserve: number
}

function normalizeConfig(config: LumpSumVsDcaConfig): NormalizedConfig {
  const investmentAmount = Math.max(0, config.investmentAmount)
  const horizonYears = Math.max(1, Math.floor(config.horizonYears))
  const maxMonths = horizonYears * 12
  const phasingMonths = Math.max(1, Math.min(Math.floor(config.phasingMonths), maxMonths))

  return {
    investmentAmount,
    phasingMonths,
    horizonYears,
    annualReturnRate: config.annualReturnRate,
    cashInterestRate: Math.max(0, config.cashInterestRate ?? 0),
    taxRate: Math.max(0, config.taxRate ?? DEFAULT_TAX_RATES.KAPITALERTRAGSTEUER),
    teilfreistellung: Math.max(0, Math.min(1, config.teilfreistellung ?? DEFAULT_TAX_RATES.TEILFREISTELLUNGSQUOTE_AKTIEN)),
    sparerPauschbetrag: Math.max(0, config.sparerPauschbetrag ?? FREIBETRAG_CONSTANTS.INDIVIDUAL),
    basiszins: Math.max(0, config.basiszins ?? getBasiszinsForYear(LATEST_OFFICIAL_BASISZINS_YEAR)),
    annualReturns: config.annualReturns,
  }
}

function getYearReturnRate(config: NormalizedConfig, yearIndex: number): number {
  if (config.annualReturns && yearIndex < config.annualReturns.length) {
    return config.annualReturns[yearIndex]
  }
  return config.annualReturnRate
}

function toMonthlyRate(annualRate: number): number {
  if (annualRate <= -1) {
    return -1
  }
  return Math.pow(1 + annualRate, 1 / 12) - 1
}

function calculateLiquidationTax(
  state: SimulationState,
  config: NormalizedConfig,
  remainingFreibetrag: number,
): number {
  const unrealizedGain = Math.max(0, state.portfolioValue - state.costBasis - state.accumulatedVorabpauschale)
  const taxableGain = unrealizedGain * (1 - config.teilfreistellung)
  const taxableAfterFreibetrag = Math.max(0, taxableGain - remainingFreibetrag)
  return taxableAfterFreibetrag * config.taxRate
}

function createInitialState(investmentAmount: number, isLumpSum: boolean): SimulationState {
  return {
    portfolioValue: isLumpSum ? investmentAmount : 0,
    cashReserve: isLumpSum ? 0 : investmentAmount,
    costBasis: isLumpSum ? investmentAmount : 0,
    accumulatedVorabpauschale: 0,
    totalTaxPaid: 0,
    totalCashInterest: 0,
    totalVorabpauschale: 0,
  }
}

function simulateMonthStep(
  state: SimulationState,
  globalMonth: number,
  monthlyTranche: number,
  phasingMonths: number,
  monthlyPortfolioRate: number,
  monthlyCashRate: number,
): { contribution: number; cashInterest: number; monthWeight: number } {
  let contribution = 0
  let monthWeight = 0

  if (globalMonth <= phasingMonths && state.cashReserve > 0) {
    contribution = globalMonth === phasingMonths ? state.cashReserve : Math.min(monthlyTranche, state.cashReserve)
    state.cashReserve -= contribution
    state.portfolioValue += contribution
    state.costBasis += contribution
    const monthInYear = ((globalMonth - 1) % 12) + 1
    monthWeight = (13 - monthInYear) / 12
  }

  state.portfolioValue *= 1 + monthlyPortfolioRate
  const cashInterest = state.cashReserve > 0 ? state.cashReserve * monthlyCashRate : 0
  state.cashReserve += cashInterest
  state.totalCashInterest += cashInterest

  return { contribution, cashInterest, monthWeight }
}

function applyAnnualTax(
  state: SimulationState,
  startPortfolioValue: number,
  yearContributions: number,
  weightedTrancheBasis: number,
  yearCashInterest: number,
  config: NormalizedConfig,
): number {
  const basisertrag =
    (startPortfolioValue + weightedTrancheBasis) * config.basiszins * GERMAN_TAX_CONSTANTS.VORABPAUSCHALE_PERCENTAGE
  const actualGain = state.portfolioValue - startPortfolioValue - yearContributions
  const vorabpauschale = Math.max(0, Math.min(basisertrag, actualGain))
  const taxableVorabpauschale = vorabpauschale * (1 - config.teilfreistellung)

  const totalTaxable = yearCashInterest + taxableVorabpauschale
  const usedFreibetrag = Math.min(config.sparerPauschbetrag, totalTaxable)
  const annualTax = Math.max(0, totalTaxable - usedFreibetrag) * config.taxRate

  state.accumulatedVorabpauschale += vorabpauschale
  state.totalVorabpauschale += vorabpauschale
  state.totalTaxPaid += annualTax
  state.portfolioValue = Math.max(0, state.portfolioValue - annualTax)

  return Math.max(0, config.sparerPauschbetrag - usedFreibetrag)
}

function simulateYearStep(
  state: SimulationState,
  year: number,
  effectivePhasing: number,
  monthlyTranche: number,
  monthlyCashRate: number,
  config: NormalizedConfig,
  isLumpSum: boolean,
  applyTaxes: boolean,
): YearSnapshot {
  const monthlyPortfolioRate = toMonthlyRate(getYearReturnRate(config, year))
  const startPortfolioValue = state.portfolioValue
  let yearContributions = 0
  let yearCashInterest = 0
  let weightedTrancheBasis = 0

  for (let month = 1; month <= 12; month++) {
    const globalMonth = year * 12 + month
    if (isLumpSum) {
      state.portfolioValue *= 1 + monthlyPortfolioRate
    } else {
      const step = simulateMonthStep(
        state,
        globalMonth,
        monthlyTranche,
        effectivePhasing,
        monthlyPortfolioRate,
        monthlyCashRate,
      )
      yearContributions += step.contribution
      yearCashInterest += step.cashInterest
      weightedTrancheBasis += step.contribution * step.monthWeight
    }
  }

  const remainingFreibetrag = applyTaxes
    ? applyAnnualTax(state, startPortfolioValue, yearContributions, weightedTrancheBasis, yearCashInterest, config)
    : config.sparerPauschbetrag
  const liquidationTax = applyTaxes ? calculateLiquidationTax(state, config, remainingFreibetrag) : 0
  const totalValueBeforeSale = state.portfolioValue + state.cashReserve

  return {
    grossValue: totalValueBeforeSale,
    netValue: totalValueBeforeSale - liquidationTax,
    cumulativeTaxPaid: state.totalTaxPaid + liquidationTax,
    investedCapital: state.costBasis,
    cashReserve: state.cashReserve,
  }
}

function simulateSingleStrategy(
  config: NormalizedConfig,
  isLumpSum: boolean,
  applyTaxes: boolean,
): { outcome: StrategyOutcome; snapshots: YearSnapshot[] } {
  const state = createInitialState(config.investmentAmount, isLumpSum)
  const effectivePhasing = isLumpSum ? 1 : config.phasingMonths
  const monthlyTranche = config.investmentAmount / effectivePhasing
  const monthlyCashRate = toMonthlyRate(config.cashInterestRate)
  const snapshots: YearSnapshot[] = []

  for (let year = 0; year < config.horizonYears; year++) {
    snapshots.push(
      simulateYearStep(state, year, effectivePhasing, monthlyTranche, monthlyCashRate, config, isLumpSum, applyTaxes),
    )
  }

  const finalSnapshot = snapshots[snapshots.length - 1]
  return {
    outcome: {
      grossTerminalWealth: finalSnapshot.grossValue,
      netTerminalWealth: finalSnapshot.netValue,
      totalContributions: config.investmentAmount,
      totalCashInterest: state.totalCashInterest,
      totalVorabpauschale: state.totalVorabpauschale,
      totalTaxPaid: finalSnapshot.cumulativeTaxPaid,
    },
    snapshots,
  }
}

function determineAdvantageStrategy(netDifference: number): 'lump-sum' | 'dca' | 'equal' {
  if (Math.abs(netDifference) < 0.01) {
    return 'equal'
  }
  return netDifference > 0 ? 'lump-sum' : 'dca'
}

/**
 * Compares immediate lump-sum investment (Einmalanlage) against phased monthly
 * cost-averaging (Sparplan-Staffelung / DCA) under German capital gains tax rules.
 */
export function compareLumpSumVsDca(rawConfig: LumpSumVsDcaConfig): LumpSumVsDcaResult {
  const config = normalizeConfig(rawConfig)

  const lumpSumGrossRun = simulateSingleStrategy(config, true, false)
  const lumpSumNetRun = simulateSingleStrategy(config, true, true)
  const dcaGrossRun = simulateSingleStrategy(config, false, false)
  const dcaNetRun = simulateSingleStrategy(config, false, true)

  const lumpSumOutcome: StrategyOutcome = {
    ...lumpSumNetRun.outcome,
    grossTerminalWealth: lumpSumGrossRun.outcome.grossTerminalWealth,
  }
  const dcaOutcome: StrategyOutcome = {
    ...dcaNetRun.outcome,
    grossTerminalWealth: dcaGrossRun.outcome.grossTerminalWealth,
  }

  const netDifference = lumpSumOutcome.netTerminalWealth - dcaOutcome.netTerminalWealth
  const percentageAdvantage =
    dcaOutcome.netTerminalWealth > 0 ? (netDifference / dcaOutcome.netTerminalWealth) * 100 : 0

  const yearlyBreakdown: YearlyComparisonEntry[] = lumpSumNetRun.snapshots.map((lumpSnap, idx) => {
    const dcaSnap = dcaNetRun.snapshots[idx]
    return {
      year: idx + 1,
      annualReturnRate: getYearReturnRate(config, idx),
      lumpSumGross: lumpSumGrossRun.snapshots[idx].grossValue,
      lumpSumNet: lumpSnap.netValue,
      lumpSumTaxPaid: lumpSnap.cumulativeTaxPaid,
      dcaGross: dcaGrossRun.snapshots[idx].grossValue,
      dcaNet: dcaSnap.netValue,
      dcaTaxPaid: dcaSnap.cumulativeTaxPaid,
      dcaInvestedCapital: dcaSnap.investedCapital,
      dcaCashReserve: dcaSnap.cashReserve,
      netDifference: lumpSnap.netValue - dcaSnap.netValue,
    }
  })

  return {
    lumpSum: lumpSumOutcome,
    dca: dcaOutcome,
    netDifference,
    percentageAdvantage,
    advantageStrategy: determineAdvantageStrategy(netDifference),
    effectivePhasingMonths: config.phasingMonths,
    yearlyBreakdown,
  }
}
