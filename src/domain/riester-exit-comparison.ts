import { calculateRiesterClawback } from './riester-clawback'
import { DEFAULT_TAX_RATES } from './tax-constants'

export type RiesterExitOption = 'keep' | 'paid_up' | 'cancel_to_etf'

export interface RiesterExitComparisonInput {
  contractValue: number
  totalOwnContributions: number
  totalZulagenReceived: number
  totalTaxSavingsReceived: number
  contractYears: number
  ageAtDecision: number
  marginalTaxRateNow: number
  retirementTaxRate: number
  cancellationFee: number
  annualOwnContribution: number
  annualZulage: number
  annualTaxSavings: number
  riesterNetReturn: number
  etfNetReturn: number
  etfTeilfreistellungsquote: number
  horizonYears: number
}

export interface RiesterExitPathResult {
  option: RiesterExitOption
  label: string
  initialNetPayout: number
  grossEndValue: number
  endTax: number
  netEndValue: number
  deltaVsKeep: number
}

export interface RiesterExitComparisonResult {
  paths: RiesterExitPathResult[]
  bestOption: RiesterExitOption
  clawbackLoss: number
}

export function createDefaultRiesterExitComparisonInput(): RiesterExitComparisonInput {
  return {
    contractValue: 28_000,
    totalOwnContributions: 16_000,
    totalZulagenReceived: 4_500,
    totalTaxSavingsReceived: 2_500,
    contractYears: 12,
    ageAtDecision: 42,
    marginalTaxRateNow: 0.35,
    retirementTaxRate: 0.22,
    cancellationFee: 150,
    annualOwnContribution: 1_925,
    annualZulage: 175,
    annualTaxSavings: 350,
    riesterNetReturn: 0.025,
    etfNetReturn: 0.065,
    etfTeilfreistellungsquote: 0.3,
    horizonYears: 20,
  }
}

function projectEtfAfterTax(
  initialLumpSum: number,
  annualContribution: number,
  netReturn: number,
  years: number,
  teilfreistellung: number,
): { gross: number; tax: number; net: number } {
  let balance = Math.max(0, initialLumpSum)
  const yearly = Math.max(0, annualContribution)
  for (let y = 0; y < years; y++) {
    balance = (balance + yearly) * (1 + netReturn)
  }
  const costBasis = Math.max(0, initialLumpSum) + yearly * years
  const gain = Math.max(0, balance - costBasis)
  const tax = gain * (1 - Math.min(1, Math.max(0, teilfreistellung))) * DEFAULT_TAX_RATES.KAPITALERTRAGSTEUER
  return { gross: balance, tax, net: balance - tax }
}

function projectRiesterBalance(initialValue: number, annualInflow: number, netReturn: number, years: number): number {
  let balance = Math.max(0, initialValue)
  const inflow = Math.max(0, annualInflow)
  for (let y = 0; y < years; y++) {
    balance = (balance + inflow) * (1 + netReturn)
  }
  return balance
}

function buildKeepPath(input: RiesterExitComparisonInput, years: number, retTax: number): RiesterExitPathResult {
  const riesterGross = projectRiesterBalance(
    input.contractValue,
    input.annualOwnContribution + input.annualZulage,
    input.riesterNetReturn,
    years,
  )
  const riesterTax = riesterGross * retTax
  const sidecar = projectEtfAfterTax(0, input.annualTaxSavings, input.etfNetReturn, years, input.etfTeilfreistellungsquote)
  return {
    option: 'keep',
    label: 'Vertrag fortführen',
    initialNetPayout: 0,
    grossEndValue: riesterGross + sidecar.gross,
    endTax: riesterTax + sidecar.tax,
    netEndValue: riesterGross - riesterTax + sidecar.net,
    deltaVsKeep: 0,
  }
}

function buildPaidUpPath(input: RiesterExitComparisonInput, years: number, retTax: number, keepNet: number): RiesterExitPathResult {
  const riesterGross = projectRiesterBalance(input.contractValue, 0, input.riesterNetReturn, years)
  const riesterTax = riesterGross * retTax
  const etf = projectEtfAfterTax(0, input.annualOwnContribution, input.etfNetReturn, years, input.etfTeilfreistellungsquote)
  const netEndValue = riesterGross - riesterTax + etf.net
  return {
    option: 'paid_up',
    label: 'Beitragsfrei stellen + ETF',
    initialNetPayout: 0,
    grossEndValue: riesterGross + etf.gross,
    endTax: riesterTax + etf.tax,
    netEndValue,
    deltaVsKeep: netEndValue - keepNet,
  }
}

function buildCancelPath(input: RiesterExitComparisonInput, years: number, keepNet: number): {
  path: RiesterExitPathResult
  clawbackLoss: number
} {
  const clawback = calculateRiesterClawback({
    contractValue: input.contractValue,
    totalOwnContributions: input.totalOwnContributions,
    totalZulagenReceived: input.totalZulagenReceived,
    totalTaxSavingsReceived: input.totalTaxSavingsReceived,
    marginalTaxRate: input.marginalTaxRateNow,
    contractYears: input.contractYears,
    ageAtCancellation: input.ageAtDecision,
    cancellationFee: input.cancellationFee,
  })
  const etf = projectEtfAfterTax(
    clawback.netSurrenderPayout,
    input.annualOwnContribution,
    input.etfNetReturn,
    years,
    input.etfTeilfreistellungsquote,
  )
  return {
    clawbackLoss: Math.max(0, input.contractValue - clawback.netSurrenderPayout),
    path: {
      option: 'cancel_to_etf',
      label: 'Kündigen (§ 93 EStG) + ETF',
      initialNetPayout: clawback.netSurrenderPayout,
      grossEndValue: etf.gross,
      endTax: etf.tax,
      netEndValue: etf.net,
      deltaVsKeep: etf.net - keepNet,
    },
  }
}

export function calculateRiesterExitComparison(input: RiesterExitComparisonInput): RiesterExitComparisonResult {
  const years = Math.min(40, Math.max(1, Math.floor(input.horizonYears)))
  const retTax = Math.min(0.5, Math.max(0, input.retirementTaxRate))

  const keepPath = buildKeepPath(input, years, retTax)
  const paidUpPath = buildPaidUpPath(input, years, retTax, keepPath.netEndValue)
  const { path: cancelPath, clawbackLoss } = buildCancelPath(input, years, keepPath.netEndValue)

  const paths = [keepPath, paidUpPath, cancelPath]
  const best = paths.reduce((prev, curr) => (curr.netEndValue > prev.netEndValue ? curr : prev), paths[0])

  return { paths, bestOption: best.option, clawbackLoss }
}
