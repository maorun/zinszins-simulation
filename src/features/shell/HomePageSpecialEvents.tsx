import { useCallback } from 'react'
import { runPlan } from '@domain/engine/run-plan'
import type { SparplanElement } from '@domain/types/sparplan'
import { SpecialEvents } from '~/features/sonstiges/SpecialEvents'
import { useLifePlanning, useSavingsPlan, useSimulationStore, useSimulationUpdate } from '~/state'
import { buildPlanConfig } from '../../contexts/hooks/useSimulationExecution'
import { useHomePageRecalculation } from '../../hooks/useHomePageRecalculation'
import { calculatePhaseDateRanges } from '../../utils/phase-date-ranges'

export function HomePageSpecialEvents() {
  const { sparplan, startEnd, simulationAnnual } = useSavingsPlan()
  const { endOfLife } = useLifePlanning()
  const store = useSimulationStore()
  const update = useSimulationUpdate()

  const setSparplanElemente = useCallback(
    (elements: SparplanElement[]) => update({ sparplanElemente: elements }),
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

  const { handleSpecialEventsDispatch } = useHomePageRecalculation(
    sparplan,
    startEnd,
    simulationAnnual,
    setSparplanElemente,
    performSimulation,
  )

  const phaseDateRanges = calculatePhaseDateRanges(sparplan, startEnd, endOfLife)

  return (
    <SpecialEvents
      dispatch={updatedSparplan => {
        update({ sparplan: updatedSparplan })
        handleSpecialEventsDispatch(updatedSparplan)
      }}
      currentSparplans={sparplan}
      savingsStartYear={phaseDateRanges.savingsStartYear}
      savingsEndYear={phaseDateRanges.savingsEndYear}
      withdrawalStartYear={phaseDateRanges.withdrawalStartYear}
      withdrawalEndYear={phaseDateRanges.withdrawalEndYear}
    />
  )
}
