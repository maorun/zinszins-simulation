import { useCallback } from 'react'
import type { BasiszinsConfiguration } from '~/infrastructure/api/bundesbank-api'
import type { SimulationData } from '../helpers/config-types'
import { createPlanConfig, runPlan } from '@domain/engine/run-plan'
import type { SimulationAnnualType } from '@domain/types/simulation'
import type { ReturnMode } from '@domain/types/returns'
import type { SparplanElement } from '@domain/types/sparplan'
import { logError } from '../../utils/logger'

export interface SimulationExecutionState {
  rendite: number
  returnMode: ReturnMode
  averageReturn: number
  standardDeviation: number
  randomSeed: number | undefined
  variableReturns: Record<number, number>
  historicalIndex: string
  blackSwanReturns: Record<number, number> | null
  inflationScenarioRates: Record<number, number> | null
  inflationScenarioReturnModifiers: Record<number, number> | null
  multiAssetConfig: import('@domain/multi-asset-portfolio').MultiAssetPortfolioConfig
  simulationAnnual: SimulationAnnualType
  sparplanElemente: SparplanElement[]
  startEnd: [number, number]
  steuerlast: number
  teilfreistellungsquote: number
  freibetragPerYear: { [year: number]: number }
  basiszinsConfiguration: BasiszinsConfiguration
  steuerReduzierenEndkapitalSparphase: boolean
  inflationAktivSparphase: boolean
  inflationsrateSparphase: number
  inflationAnwendungSparphase: 'sparplan' | 'gesamtmenge'
  guenstigerPruefungAktiv: boolean
  personalTaxRate: number
  kirchensteuerAktiv: boolean
  kirchensteuersatz: number
}

/**
 * Translate the execution state into the configuration of the engine.
 * The savings elements are the elements of the state, because the screen edits them.
 */
export function buildPlanConfig(state: SimulationExecutionState) {
  return createPlanConfig({
    startEnd: state.startEnd,
    rendite: state.rendite,
    returnMode: state.returnMode,
    averageReturn: state.averageReturn,
    standardDeviation: state.standardDeviation,
    randomSeed: state.randomSeed,
    variableReturns: state.variableReturns,
    historicalIndex: state.historicalIndex,
    multiAssetConfig: state.multiAssetConfig,
    simulationAnnual: state.simulationAnnual,
    steuerlast: state.steuerlast,
    teilfreistellungsquote: state.teilfreistellungsquote,
    freibetragPerYear: state.freibetragPerYear,
    basiszinsConfiguration: state.basiszinsConfiguration,
    steuerReduzierenEndkapitalSparphase: state.steuerReduzierenEndkapitalSparphase,
    inflationAktivSparphase: state.inflationAktivSparphase,
    inflationsrateSparphase: state.inflationsrateSparphase,
    inflationAnwendungSparphase: state.inflationAnwendungSparphase,
    guenstigerPruefungAktiv: state.guenstigerPruefungAktiv,
    personalTaxRate: state.personalTaxRate,
    kirchensteuerAktiv: state.kirchensteuerAktiv,
    kirchensteuersatz: state.kirchensteuersatz,
  })
}

export function useSimulationExecution(
  state: SimulationExecutionState,
  setIsLoading: (loading: boolean) => void,
  setSimulationData: (data: SimulationData | null) => void,
) {
  const yearToday = new Date().getFullYear()

  const performSimulation = useCallback(
    async (overwrite: { rendite?: number } = {}) => {
      setIsLoading(true)
      try {
        const { savings } = runPlan(buildPlanConfig(state), {
          yearToday,
          renditeOverride: overwrite.rendite,
          elements: state.sparplanElemente,
          blackSwanReturns: state.blackSwanReturns,
          inflationScenarioRates: state.inflationScenarioRates,
          inflationScenarioReturnModifiers: state.inflationScenarioReturnModifiers,
        })
        setSimulationData({ sparplanElements: savings })
      } catch (error) {
        logError('Simulation error:', undefined, error instanceof Error ? error : undefined)
      } finally {
        setIsLoading(false)
      }
    },
    // Note: Using state object as dependency will cause re-renders when any property changes,
    // but ensures proper dependency tracking. setIsLoading and setSimulationData are React
    // state setters which are guaranteed to be stable between renders.
    [state, yearToday, setIsLoading, setSimulationData],
  )

  return { performSimulation }
}
