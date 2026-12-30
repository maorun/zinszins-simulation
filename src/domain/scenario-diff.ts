export interface ScenarioInputParams {
  name: string
  initialCapital: number
  monthlySavings: number
  years: number
  annualReturnPercent: number
  taxRatePercent: number
  inflationPercent: number
  monthlyWithdrawal: number
}

export interface ScenarioSnapshot extends ScenarioInputParams {
  terminalWealth: number
  totalTaxes: number
  netMonthlyWithdrawal: number
  durationYears: number
}

export type ScenarioParameterKey =
  | 'initialCapital'
  | 'monthlySavings'
  | 'years'
  | 'annualReturnPercent'
  | 'taxRatePercent'
  | 'inflationPercent'
  | 'monthlyWithdrawal'

export interface ParameterDiff {
  key: ScenarioParameterKey
  label: string
  unit: 'EUR' | 'Jahre' | '%'
  valueA: number
  valueB: number
  delta: number
  changed: boolean
}

export type OutcomeMetricKey =
  | 'terminalWealth'
  | 'totalTaxes'
  | 'netMonthlyWithdrawal'
  | 'durationYears'

export interface OutcomeDelta {
  key: OutcomeMetricKey
  label: string
  unit: 'EUR' | 'EUR/Monat' | 'Jahre'
  valueA: number
  valueB: number
  delta: number
  deltaPercent: number | null
}

export interface ScenarioDiffResult {
  scenarioAName: string
  scenarioBName: string
  parameterDiffs: ParameterDiff[]
  changedParameters: ParameterDiff[]
  hasParameterChanges: boolean
  outcomeDeltas: {
    terminalWealth: OutcomeDelta
    totalTaxes: OutcomeDelta
    netMonthlyWithdrawal: OutcomeDelta
    durationYears: OutcomeDelta
  }
}

interface ParameterMeta {
  key: ScenarioParameterKey
  label: string
  unit: 'EUR' | 'Jahre' | '%'
}

const PARAMETER_META: ParameterMeta[] = [
  { key: 'initialCapital', label: 'Anfangskapital', unit: 'EUR' },
  { key: 'monthlySavings', label: 'Monatliche Sparrate', unit: 'EUR' },
  { key: 'years', label: 'Ansparzeitraum', unit: 'Jahre' },
  { key: 'annualReturnPercent', label: 'Erwartete Rendite p.a.', unit: '%' },
  { key: 'taxRatePercent', label: 'Effektiver Steuersatz', unit: '%' },
  { key: 'inflationPercent', label: 'Inflation p.a.', unit: '%' },
  { key: 'monthlyWithdrawal', label: 'Monatliche Entnahme', unit: 'EUR' },
]

function roundDiff(value: number): number {
  const rounded = Math.round(value * 1_000_000) / 1_000_000
  return rounded === 0 ? 0 : rounded
}

function computeDeltaPercent(valueA: number, delta: number): number | null {
  if (delta === 0) {
    return 0
  }
  if (valueA === 0) {
    return null
  }
  return roundDiff((delta / Math.abs(valueA)) * 100)
}

function buildParameterDiff(
  meta: ParameterMeta,
  scenarioA: ScenarioSnapshot,
  scenarioB: ScenarioSnapshot,
): ParameterDiff {
  const valueA = scenarioA[meta.key]
  const valueB = scenarioB[meta.key]
  const delta = roundDiff(valueB - valueA)
  return {
    key: meta.key,
    label: meta.label,
    unit: meta.unit,
    valueA,
    valueB,
    delta,
    changed: Math.abs(delta) > 1e-9,
  }
}

function buildOutcomeDelta(
  key: OutcomeMetricKey,
  label: string,
  unit: 'EUR' | 'EUR/Monat' | 'Jahre',
  valueA: number,
  valueB: number,
): OutcomeDelta {
  const delta = roundDiff(valueB - valueA)
  return {
    key,
    label,
    unit,
    valueA,
    valueB,
    delta,
    deltaPercent: computeDeltaPercent(valueA, delta),
  }
}

export function compareScenarioSnapshots(
  scenarioA: ScenarioSnapshot,
  scenarioB: ScenarioSnapshot,
): ScenarioDiffResult {
  const parameterDiffs = PARAMETER_META.map(meta => buildParameterDiff(meta, scenarioA, scenarioB))
  const changedParameters = parameterDiffs.filter(diff => diff.changed)

  return {
    scenarioAName: scenarioA.name,
    scenarioBName: scenarioB.name,
    parameterDiffs,
    changedParameters,
    hasParameterChanges: changedParameters.length > 0,
    outcomeDeltas: {
      terminalWealth: buildOutcomeDelta(
        'terminalWealth',
        'Endvermögen (netto)',
        'EUR',
        scenarioA.terminalWealth,
        scenarioB.terminalWealth,
      ),
      totalTaxes: buildOutcomeDelta(
        'totalTaxes',
        'Gesamte Steuern',
        'EUR',
        scenarioA.totalTaxes,
        scenarioB.totalTaxes,
      ),
      netMonthlyWithdrawal: buildOutcomeDelta(
        'netMonthlyWithdrawal',
        'Netto-Entnahme / Monat',
        'EUR/Monat',
        scenarioA.netMonthlyWithdrawal,
        scenarioB.netMonthlyWithdrawal,
      ),
      durationYears: buildOutcomeDelta(
        'durationYears',
        'Portfoliodauer',
        'Jahre',
        scenarioA.durationYears,
        scenarioB.durationYears,
      ),
    },
  }
}

function simulatePortfolioDurationYears(
  startingWealth: number,
  monthlyWithdrawal: number,
  realAnnualReturnPercent: number,
): number {
  if (startingWealth <= 0 || monthlyWithdrawal <= 0) {
    return 0
  }
  const maxMonths = 1200
  const monthlyRate = realAnnualReturnPercent / 100 / 12
  let balance = startingWealth
  let months = 0

  while (balance > 0 && months < maxMonths) {
    balance = balance * (1 + monthlyRate) - monthlyWithdrawal
    months += 1
  }

  return Math.round((months / 12) * 10) / 10
}

export function estimateScenarioSnapshot(input: ScenarioInputParams): ScenarioSnapshot {
  const months = Math.max(0, Math.round(input.years)) * 12
  const monthlyRate = input.annualReturnPercent / 100 / 12
  let capital = Math.max(0, input.initialCapital)
  const monthlySavings = Math.max(0, input.monthlySavings)

  for (let m = 0; m < months; m += 1) {
    capital = capital * (1 + monthlyRate) + monthlySavings
  }

  const totalContributed = Math.max(0, input.initialCapital) + monthlySavings * months
  const grossGain = Math.max(0, capital - totalContributed)
  const taxFraction = Math.max(0, Math.min(100, input.taxRatePercent)) / 100
  const totalTaxes = Math.round(grossGain * taxFraction * 100) / 100
  const terminalWealth = Math.round((capital - totalTaxes) * 100) / 100
  const withdrawal = Math.max(0, input.monthlyWithdrawal)
  const netMonthlyWithdrawal = Math.round(withdrawal * (1 - taxFraction) * 100) / 100
  const durationYears = simulatePortfolioDurationYears(
    terminalWealth,
    withdrawal,
    input.annualReturnPercent - input.inflationPercent,
  )

  return {
    ...input,
    terminalWealth,
    totalTaxes,
    netMonthlyWithdrawal,
    durationYears,
  }
}

export function getDefaultScenarioPresets(): ScenarioSnapshot[] {
  return [
    estimateScenarioSnapshot({
      name: 'Basisszenario (ETF)',
      initialCapital: 25000,
      monthlySavings: 500,
      years: 25,
      annualReturnPercent: 7.0,
      taxRatePercent: 18.46,
      inflationPercent: 2.0,
      monthlyWithdrawal: 1800,
    }),
    estimateScenarioSnapshot({
      name: 'Höhere Sparrate',
      initialCapital: 25000,
      monthlySavings: 800,
      years: 25,
      annualReturnPercent: 7.0,
      taxRatePercent: 18.46,
      inflationPercent: 2.0,
      monthlyWithdrawal: 2200,
    }),
    estimateScenarioSnapshot({
      name: 'Konservativ',
      initialCapital: 30000,
      monthlySavings: 500,
      years: 20,
      annualReturnPercent: 4.5,
      taxRatePercent: 26.38,
      inflationPercent: 2.2,
      monthlyWithdrawal: 1200,
    }),
  ]
}
