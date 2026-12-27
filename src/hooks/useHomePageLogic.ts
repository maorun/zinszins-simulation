import { useMemo } from 'react'
import {
  usePerformSimulation,
  useReturnConfig,
  useSavingsPlan,
  useSimulationSelector,
  useSimulationSetters,
  type SimulationStoreState,
} from '~/state'
import { useScenarioApplication } from './useScenarioApplication'
import { useReturnConfiguration } from './useReturnConfiguration'
import { useHomePageRecalculation } from './useHomePageRecalculation'
import { calculatePhaseDateRanges } from '../utils/phase-date-ranges'

const selectEndOfLife = (state: SimulationStoreState) => state.endOfLife

/**
 * Custom hook that aggregates all HomePage-specific logic and handlers
 */
function useScenarioHandler(
  setters: ReturnType<typeof useSimulationSetters>,
  performSimulation: ReturnType<typeof usePerformSimulation>,
) {
  return useScenarioApplication({
    setStartEnd: setters.setStartEnd,
    setReturnMode: setters.setReturnMode,
    setRendite: setters.setRendite,
    setAverageReturn: setters.setAverageReturn,
    setStandardDeviation: setters.setStandardDeviation,
    setSteuerlast: setters.setSteuerlast,
    setTeilfreistellungsquote: setters.setTeilfreistellungsquote,
    setFreibetragPerYear: setters.setFreibetragPerYear,
    setInflationAktivSparphase: setters.setInflationAktivSparphase,
    setInflationsrateSparphase: setters.setInflationsrateSparphase,
    setSparplan: setters.setSparplan,
    performSimulation,
  })
}

/**
 * Custom hook that aggregates all HomePage-specific logic and handlers
 */
export function useHomePageLogic() {
  const { sparplan, startEnd, simulationAnnual } = useSavingsPlan()
  const returnConfigSlice = useReturnConfig()
  const endOfLife = useSimulationSelector(selectEndOfLife)
  const setters = useSimulationSetters()
  const performSimulation = usePerformSimulation()

  const { handleApplyScenario } = useScenarioHandler(setters, performSimulation)
  const returnConfig = useReturnConfiguration(returnConfigSlice)

  const { handleRecalculate, handleSpecialEventsDispatch } = useHomePageRecalculation(
    sparplan,
    startEnd,
    simulationAnnual,
    setters.setSparplanElemente,
    performSimulation,
  )

  // Memoize phase date ranges calculation
  const phaseDateRanges = useMemo(
    () => calculatePhaseDateRanges(sparplan, startEnd, endOfLife),
    [sparplan, startEnd, endOfLife],
  )

  return {
    handleApplyScenario,
    returnConfig,
    handleRecalculate,
    handleSpecialEventsDispatch,
    phaseDateRanges,
  }
}
