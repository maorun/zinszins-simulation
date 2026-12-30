import { describe, it, expect } from 'vitest'
import {
  compareScenarioSnapshots,
  estimateScenarioSnapshot,
  getDefaultScenarioPresets,
  type ScenarioSnapshot,
} from './scenario-diff'

const BASE_SCENARIO: ScenarioSnapshot = {
  name: 'Basis',
  initialCapital: 25000,
  monthlySavings: 500,
  years: 25,
  annualReturnPercent: 7.0,
  taxRatePercent: 18.46,
  inflationPercent: 2.0,
  monthlyWithdrawal: 1800,
  terminalWealth: 420000,
  totalTaxes: 45000,
  netMonthlyWithdrawal: 1467.72,
  durationYears: 32.5,
}

describe('compareScenarioSnapshots', () => {
  it('returns no changed parameters and zero deltas for identical scenarios', () => {
    const result = compareScenarioSnapshots(BASE_SCENARIO, { ...BASE_SCENARIO })

    expect(result.hasParameterChanges).toBe(false)
    expect(result.changedParameters).toHaveLength(0)
    expect(result.parameterDiffs).toHaveLength(7)
    expect(result.parameterDiffs.every(diff => !diff.changed && diff.delta === 0)).toBe(true)

    expect(result.outcomeDeltas.terminalWealth.delta).toBe(0)
    expect(result.outcomeDeltas.terminalWealth.deltaPercent).toBe(0)
    expect(result.outcomeDeltas.totalTaxes.delta).toBe(0)
    expect(result.outcomeDeltas.netMonthlyWithdrawal.delta).toBe(0)
    expect(result.outcomeDeltas.durationYears.delta).toBe(0)
  })

  it('highlights only changed input parameters with old/new values and delta', () => {
    const scenarioB: ScenarioSnapshot = {
      ...BASE_SCENARIO,
      name: 'Optimistisch',
      monthlySavings: 750,
      annualReturnPercent: 8.5,
    }

    const result = compareScenarioSnapshots(BASE_SCENARIO, scenarioB)

    expect(result.scenarioAName).toBe('Basis')
    expect(result.scenarioBName).toBe('Optimistisch')
    expect(result.hasParameterChanges).toBe(true)
    expect(result.changedParameters).toHaveLength(2)

    const savingsDiff = result.changedParameters.find(d => d.key === 'monthlySavings')
    expect(savingsDiff).toMatchObject({
      valueA: 500,
      valueB: 750,
      delta: 250,
      changed: true,
    })

    const returnDiff = result.changedParameters.find(d => d.key === 'annualReturnPercent')
    expect(returnDiff).toMatchObject({
      valueA: 7.0,
      valueB: 8.5,
      delta: 1.5,
      changed: true,
    })

    const yearsDiff = result.parameterDiffs.find(d => d.key === 'years')
    expect(yearsDiff?.changed).toBe(false)
  })

  it('computes positive and negative outcome deltas accurately', () => {
    const scenarioB: ScenarioSnapshot = {
      ...BASE_SCENARIO,
      name: 'Gemischt',
      terminalWealth: 525000,
      totalTaxes: 36000,
      netMonthlyWithdrawal: 1600,
      durationYears: 28.0,
    }

    const result = compareScenarioSnapshots(BASE_SCENARIO, scenarioB)

    expect(result.outcomeDeltas.terminalWealth.delta).toBe(105000)
    expect(result.outcomeDeltas.terminalWealth.deltaPercent).toBe(25)

    expect(result.outcomeDeltas.totalTaxes.delta).toBe(-9000)
    expect(result.outcomeDeltas.totalTaxes.deltaPercent).toBe(-20)

    expect(result.outcomeDeltas.netMonthlyWithdrawal.delta).toBeCloseTo(132.28, 2)
    expect(result.outcomeDeltas.durationYears.delta).toBe(-4.5)
  })

  it('handles zero baseline values and floating point precision edge cases', () => {
    const zeroBase: ScenarioSnapshot = {
      ...BASE_SCENARIO,
      annualReturnPercent: 0.1 + 0.2,
      terminalWealth: 0,
      totalTaxes: 0,
      netMonthlyWithdrawal: 0,
      durationYears: 0,
    }
    const nonZeroB: ScenarioSnapshot = {
      ...BASE_SCENARIO,
      annualReturnPercent: 0.3,
      terminalWealth: 100000,
      totalTaxes: 0,
      netMonthlyWithdrawal: 500,
      durationYears: 15,
    }

    const result = compareScenarioSnapshots(zeroBase, nonZeroB)

    const returnDiff = result.parameterDiffs.find(d => d.key === 'annualReturnPercent')
    expect(returnDiff?.changed).toBe(false)
    expect(returnDiff?.delta).toBe(0)

    expect(result.outcomeDeltas.terminalWealth.delta).toBe(100000)
    expect(result.outcomeDeltas.terminalWealth.deltaPercent).toBeNull()
    expect(result.outcomeDeltas.totalTaxes.delta).toBe(0)
    expect(result.outcomeDeltas.totalTaxes.deltaPercent).toBe(0)
  })
})

describe('estimateScenarioSnapshot & getDefaultScenarioPresets', () => {
  it('deterministically estimates outcomes and handles zero withdrawal/years', () => {
    const zeroCase = estimateScenarioSnapshot({
      name: 'Zero',
      initialCapital: 10000,
      monthlySavings: 0,
      years: 0,
      annualReturnPercent: 5,
      taxRatePercent: 25,
      inflationPercent: 2,
      monthlyWithdrawal: 0,
    })

    expect(zeroCase.terminalWealth).toBe(10000)
    expect(zeroCase.totalTaxes).toBe(0)
    expect(zeroCase.netMonthlyWithdrawal).toBe(0)
    expect(zeroCase.durationYears).toBe(0)
  })

  it('provides non-empty default presets with distinct scenarios', () => {
    const presets = getDefaultScenarioPresets()
    expect(presets.length).toBeGreaterThanOrEqual(2)
    const diff = compareScenarioSnapshots(presets[0], presets[1])
    expect(diff.hasParameterChanges).toBe(true)
  })
})
