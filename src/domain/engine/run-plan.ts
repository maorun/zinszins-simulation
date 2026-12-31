/**
 * The one entry point for a full simulation.
 *
 * `runPlan` takes a `SimulationConfig` and returns the savings result and the withdrawal result.
 * The screen, the export and the overview summary call it. Do not call `simulate` or
 * `calculateWithdrawal` from another place. A new setting is added here (or in
 * `withdrawal-params.ts`) and each caller gets it.
 */

import { simulate, type SimulateOptions } from '@domain/simulate'
import { calculateSegmentedWithdrawal, calculateWithdrawal, type WithdrawalResult } from '@domain/withdrawal'
import { createDefaultMultiAssetConfig } from '@domain/multi-asset-portfolio'
import { convertSparplanToElements } from '@domain/sparplan-utils'
import type { ReturnConfiguration } from '@domain/types/returns'
import type { SimulationConfig } from '@domain/types/simulation-config'
import type { SparplanElement } from '@domain/types/sparplan'
import { buildFinalReturnConfig } from './return-configuration'
import { prepareVariableInflationRates } from './simulation-helpers'
import { buildWithdrawalParams, getEffectiveStatutoryPensionConfig } from './withdrawal-params'
import { DEFAULT_TAX_RATES } from '../tax-constants'

/** Tax rate of the segmented withdrawal (Kapitalertragsteuer incl. Solidaritätszuschlag) */
const SEGMENTED_WITHDRAWAL_TAX_RATE = DEFAULT_TAX_RATES.KAPITALERTRAGSTEUER

export interface PlanResult {
  /** The savings plan elements with their simulation */
  savings: SparplanElement[]
  /** The withdrawal result, or null if the configuration has no withdrawal */
  withdrawal: WithdrawalResult | null
}

export interface PlanOptions {
  /** Year in which the savings simulation starts. Default: the current year. */
  yearToday?: number
  /** Fixed return in percent. It replaces the return mode of the configuration. */
  renditeOverride?: number
  /** Elements to simulate. Default: the elements of `config.sparplan`. */
  elements?: SparplanElement[]
  /** Elements that a savings simulation already filled. `runPlan` does not simulate them again. */
  simulatedElements?: SparplanElement[]
  /** Return per year from Black Swan events (variable return mode only) */
  blackSwanReturns?: Record<number, number> | null
  /** Inflation rate per year from an inflation scenario */
  inflationScenarioRates?: Record<number, number> | null
  /** Return modifier per year from an inflation scenario (variable return mode only) */
  inflationScenarioReturnModifiers?: Record<number, number> | null
}

/**
 * Create a configuration from neutral values (no return, no tax, no savings plan).
 * A caller that knows only a part of the settings sets those and leaves the rest neutral.
 * The neutral values are not the defaults of the app: they switch each optional setting off.
 */
export function createPlanConfig(
  settings: Pick<SimulationConfig, 'startEnd'> & Partial<SimulationConfig>,
): SimulationConfig {
  return {
    rendite: 0,
    steuerlast: 0,
    teilfreistellungsquote: 0,
    freibetragPerYear: {},
    returnMode: 'fixed',
    averageReturn: 0,
    standardDeviation: 0,
    variableReturns: {},
    sparplan: [],
    simulationAnnual: 'yearly',
    ...settings,
  }
}

function buildSavingsReturnConfig(config: SimulationConfig, options: PlanOptions): ReturnConfiguration {
  return buildFinalReturnConfig(
    { rendite: options.renditeOverride },
    {
      returnMode: config.returnMode,
      rendite: config.rendite,
      averageReturn: config.averageReturn,
      standardDeviation: config.standardDeviation,
      randomSeed: config.randomSeed,
      variableReturns: config.variableReturns,
      historicalIndex: config.historicalIndex ?? 'dax',
      multiAssetConfig: config.multiAssetConfig ?? createDefaultMultiAssetConfig(),
      blackSwanReturns: options.blackSwanReturns ?? null,
      inflationScenarioReturnModifiers: options.inflationScenarioReturnModifiers ?? null,
    },
  )
}

function buildSavingsParams(
  config: SimulationConfig,
  elements: SparplanElement[],
  yearToday: number,
  options: PlanOptions,
): SimulateOptions {
  const [endYear] = config.startEnd
  const inflationAktivSparphase = config.inflationAktivSparphase ?? false
  const inflationsrateSparphase = config.inflationsrateSparphase ?? 0

  return {
    startYear: yearToday,
    endYear,
    elements,
    returnConfig: buildSavingsReturnConfig(config, options),
    steuerlast: config.steuerlast / 100,
    simulationAnnual: config.simulationAnnual,
    teilfreistellungsquote: config.teilfreistellungsquote / 100,
    freibetragPerYear: config.freibetragPerYear,
    steuerReduzierenEndkapital: config.steuerReduzierenEndkapitalSparphase,
    basiszinsConfiguration: config.basiszinsConfiguration,
    inflationAktivSparphase,
    inflationsrateSparphase,
    inflationAnwendungSparphase: config.inflationAnwendungSparphase,
    variableInflationRates:
      prepareVariableInflationRates(
        options.inflationScenarioRates ?? null,
        inflationAktivSparphase,
        inflationsrateSparphase,
        yearToday,
        endYear,
      ) || {},
    guenstigerPruefungAktiv: config.guenstigerPruefungAktiv,
    personalTaxRate: config.personalTaxRate,
    kirchensteuerAktiv: config.kirchensteuerAktiv,
    kirchensteuersatz: config.kirchensteuersatz,
  }
}

function runSavingsPhase(config: SimulationConfig, options: PlanOptions): SparplanElement[] {
  if (options.simulatedElements) {
    return options.simulatedElements
  }

  const elements =
    options.elements ?? convertSparplanToElements(config.sparplan, config.startEnd, config.simulationAnnual)
  const yearToday = options.yearToday ?? new Date().getFullYear()

  return simulate(buildSavingsParams(config, elements, yearToday, options))
}

function runWithdrawalPhase(config: SimulationConfig, elements: SparplanElement[]): WithdrawalResult | null {
  const { withdrawal } = config
  if (!withdrawal) {
    return null
  }

  if (withdrawal.useSegmentedWithdrawal) {
    return calculateSegmentedWithdrawal(elements, {
      segments: withdrawal.withdrawalSegments,
      taxRate: SEGMENTED_WITHDRAWAL_TAX_RATE,
      freibetragPerYear: undefined,
      statutoryPensionConfig: getEffectiveStatutoryPensionConfig(config) || undefined,
    })
  }

  return calculateWithdrawal(buildWithdrawalParams(config, withdrawal, elements)).result
}

/**
 * Run the savings phase and, if `config.withdrawal` is set, the withdrawal phase.
 *
 * The withdrawal phase starts in the year after the end of the savings phase
 * (`config.startEnd[0]`) and ends in `config.endOfLife` (`config.startEnd[1]` if not set).
 */
export function runPlan(config: SimulationConfig, options: PlanOptions = {}): PlanResult {
  const savings = runSavingsPhase(config, options)
  const withdrawal = runWithdrawalPhase(config, savings)
  return { savings, withdrawal }
}
