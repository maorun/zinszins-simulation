/**
 * Golden master tests for the calculation.
 *
 * Each predefined scenario runs through `simulate` and `calculateWithdrawal` with a fixed
 * random seed. The yearly capital, tax and withdrawal are stored as file snapshots.
 * The withdrawal phase uses one strategy (4prozent) with seeded random returns.
 * Other withdrawal strategies are not part of this golden master.
 * Most savings phase snapshots hold a tax of 0, because the yearly gains stay below the
 * Sparerpauschbetrag. The withdrawal snapshots cover the tax calculation.
 * `calculateWithdrawal` must not change `elements`. Both snapshot tests of a scenario share them.
 * The architecture steps in ROADMAP.md must not change these snapshots.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { getPredefinedScenarios } from '../../helpers/predefined-scenarios'
import { calculateWithdrawal } from '../../helpers/withdrawal'
import type { ReturnConfiguration } from '../utils/random-returns'
import { simulate } from '../utils/simulate'
import { convertSparplanToElements } from '../utils/sparplan-utils'

const RANDOM_SEED = 42
const WITHDRAWAL_YEARS = 25
const EXPECTED_SCENARIO_COUNT = 9

// The scenario data reads the current year when the module loads. Fix the date before the
// imports run. `vitest.global-setup.ts` fixes the time zone, because the savings plan start
// dates are parsed as UTC. Both keep the snapshots stable on each machine.
vi.hoisted(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-01-01T12:00:00Z'))
})

function round(value: number | undefined): number | null {
  return value === undefined ? null : Math.round(value * 100) / 100
}

function buildSavingsReturnConfig(config: {
  returnMode: string
  rendite: number
  averageReturn: number
  standardDeviation: number
  variableReturns: Record<number, number>
}): ReturnConfiguration {
  if (config.returnMode === 'random') {
    return {
      mode: 'random',
      randomConfig: {
        averageReturn: config.averageReturn / 100,
        standardDeviation: config.standardDeviation / 100,
        seed: RANDOM_SEED,
      },
    }
  }
  if (config.returnMode === 'variable') {
    return { mode: 'variable', variableConfig: { yearlyReturns: config.variableReturns } }
  }
  return { mode: 'fixed', fixedRate: config.rendite / 100 }
}

function formatSnapshot(rows: Array<Record<string, number | null>>): string {
  return rows.map(row => JSON.stringify(row)).join('\n') + '\n'
}

describe('Golden master: calculation', () => {
  const scenarios = getPredefinedScenarios()

  afterAll(() => {
    vi.useRealTimers()
  })

  it('covers all predefined scenarios', () => {
    expect(scenarios).toHaveLength(EXPECTED_SCENARIO_COUNT)
  })

  describe.each(scenarios.map(scenario => [scenario.id, scenario] as const))('%s', (id, scenario) => {
    const config = scenario.configuration
    const [startYear, endYear] = config.startEnd
    const elements = convertSparplanToElements(config.sparplan, config.startEnd, config.simulationAnnual)

    beforeAll(() => {
      simulate({
        startYear,
        endYear,
        elements,
        returnConfig: buildSavingsReturnConfig(config),
        steuerlast: config.steuerlast / 100,
        simulationAnnual: config.simulationAnnual,
        teilfreistellungsquote: config.teilfreistellungsquote / 100,
        freibetragPerYear: config.freibetragPerYear,
      })
    })

    it('matches the savings phase snapshot', async () => {
      const rows = []
      for (let year = startYear; year <= endYear; year++) {
        let endkapital = 0
        let bezahlteSteuer = 0
        let zinsen = 0
        for (const element of elements) {
          const entry = element.simulation[year]
          endkapital += entry?.endkapital ?? 0
          bezahlteSteuer += entry?.bezahlteSteuer ?? 0
          zinsen += entry?.zinsen ?? 0
        }
        rows.push({ year, endkapital: round(endkapital), bezahlteSteuer: round(bezahlteSteuer), zinsen: round(zinsen) })
      }
      await expect(formatSnapshot(rows)).toMatchFileSnapshot(`./__snapshots__/${id}.savings.snap`)
    })

    it('matches the withdrawal phase snapshot', async () => {
      const withdrawalStart = endYear + 1
      const withdrawalEnd = endYear + WITHDRAWAL_YEARS
      const { result } = calculateWithdrawal({
        elements,
        startYear: withdrawalStart,
        endYear: withdrawalEnd,
        strategy: '4prozent',
        returnConfig: {
          mode: 'random',
          randomConfig: { averageReturn: 0.05, standardDeviation: 0.12, seed: RANDOM_SEED },
        },
        taxRate: config.steuerlast / 100,
        teilfreistellungsquote: config.teilfreistellungsquote / 100,
        freibetragPerYear: config.freibetragPerYear,
      })
      const rows = []
      for (let year = withdrawalStart; year <= withdrawalEnd; year++) {
        const entry = result[year]
        rows.push({
          year,
          startkapital: round(entry?.startkapital),
          entnahme: round(entry?.entnahme),
          bezahlteSteuer: round(entry?.bezahlteSteuer),
          endkapital: round(entry?.endkapital),
        })
      }
      await expect(formatSnapshot(rows)).toMatchFileSnapshot(`./__snapshots__/${id}.withdrawal.snap`)
    })
  })
})
