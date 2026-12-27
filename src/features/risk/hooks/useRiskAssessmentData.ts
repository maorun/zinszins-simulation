import { useCallback } from 'react'
import { runPlan } from '@domain/engine/run-plan'
import {
  useReturnConfig,
  useSavingsPlan,
  useScenarioConfig,
  useSimulationResults,
  useSimulationStore,
  useSimulationUpdate,
} from '~/state'
import { buildPlanConfig } from '../../../contexts/hooks/useSimulationExecution'
import { useRiskCalculations } from './useRiskCalculations'
import { useRiskEventHandlers } from './useRiskEventHandlers'
import { getRiskConfig, getPhaseTitle } from '../risk-assessment-helpers'
import type { RandomReturnConfig } from '@domain/types/returns'

interface UseRiskAssessmentDataParams {
  phase: 'savings' | 'withdrawal'
  config?: RandomReturnConfig
}

function useRiskScenarioActions() {
  const store = useSimulationStore()
  const update = useSimulationUpdate()

  const setBlackSwanReturns = useCallback(
    (returns: Record<number, number> | null) => update({ blackSwanReturns: returns }),
    [update],
  )
  const setBlackSwanEventName = useCallback(
    (name: string) => update({ blackSwanEventName: name }),
    [update],
  )
  const setInflationScenarioRates = useCallback(
    (rates: Record<number, number> | null) => update({ inflationScenarioRates: rates }),
    [update],
  )
  const setInflationScenarioReturnModifiers = useCallback(
    (modifiers: Record<number, number> | null) => update({ inflationScenarioReturnModifiers: modifiers }),
    [update],
  )
  const setInflationScenarioName = useCallback(
    (name: string) => update({ inflationScenarioName: name }),
    [update],
  )

  const performSimulation = useCallback(() => {
    const state = store.getState()
    const { savings } = runPlan(buildPlanConfig({ ...state, randomSeed: state.randomSeed }), {
      yearToday: new Date().getFullYear(),
      elements: state.sparplanElemente,
      blackSwanReturns: state.blackSwanReturns,
      inflationScenarioRates: state.inflationScenarioRates,
      inflationScenarioReturnModifiers: state.inflationScenarioReturnModifiers,
    })
    store.update({ simulationData: { sparplanElements: savings }, isLoading: false })
  }, [store])

  return {
    setBlackSwanReturns,
    setBlackSwanEventName,
    setInflationScenarioRates,
    setInflationScenarioReturnModifiers,
    setInflationScenarioName,
    performSimulation,
  }
}

/**
 * Custom hook to consolidate all risk assessment data and handlers
 */
export function useRiskAssessmentData({ phase, config }: UseRiskAssessmentDataParams) {
  const { simulationData } = useSimulationResults()
  const { averageReturn, standardDeviation, randomSeed, returnMode } = useReturnConfig()
  const { startEnd } = useSavingsPlan()
  const { blackSwanReturns, blackSwanEventName } = useScenarioConfig()
  const actions = useRiskScenarioActions()

  const { handleBlackSwanChange, handleInflationScenarioChange } = useRiskEventHandlers(actions)

  const riskConfig = getRiskConfig(phase, config, averageReturn, standardDeviation, randomSeed ?? 12345)
  const { portfolioData, riskMetrics, hasRiskData } = useRiskCalculations(simulationData)

  const phaseTitle = getPhaseTitle(phase)
  const simulationStartYear = startEnd?.[0] ?? 2025

  return {
    simulationData,
    returnMode,
    riskConfig,
    portfolioData,
    riskMetrics,
    hasRiskData,
    phaseTitle,
    simulationStartYear,
    blackSwanReturns,
    blackSwanEventName,
    handleBlackSwanChange,
    handleInflationScenarioChange,
  }
}
