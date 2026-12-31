import { useCallback, useContext, useMemo, useRef, useSyncExternalStore } from 'react'
import { createPlanConfig, runPlan } from '@domain/engine/run-plan'
import { logError } from '~/utils/logger'
import { SimulationStoreContext } from './SimulationStoreContext'
import { createSetters, type SimulationSetters } from './setters'
import { shallowEqual, type SimulationStore } from './simulation-store'
import {
  GOALS_AND_INSURANCE_KEYS,
  INFLATION_CONFIG_KEYS,
  LIFE_PLANNING_KEYS,
  RETURN_CONFIG_KEYS,
  SAVINGS_PLAN_KEYS,
  SCENARIO_KEYS,
  SIMULATION_RESULT_KEYS,
  TAX_CONFIG_KEYS,
  WITHDRAWAL_CONFIG_KEYS,
  type SimulationStoreState,
  type StateKey,
} from './simulation-state'

export function useSimulationStore(): SimulationStore {
  const store = useContext(SimulationStoreContext)
  if (store === undefined) {
    throw new Error('Simulation store hooks must be used within a SimulationProvider')
  }
  return store
}

/**
 * Select a part of the state. The component renders again only when the selected part changes.
 * `isEqual` compares the previous and the new selection. The default is a shallow comparison,
 * so a selector that builds a new object each time does not cause an endless loop.
 */
export function useSimulationSelector<T>(
  selector: (state: SimulationStoreState) => T,
  isEqual: (a: T, b: T) => boolean = shallowEqual,
): T {
  const store = useSimulationStore()
  // The cache is a pure memo of (state, selector, isEqual) -> selection. A write during render is safe,
  // because each render that reads the same inputs gets the same value, and a discarded render loses nothing.
  const cache = useRef<{ state: SimulationStoreState; selector: typeof selector; isEqual: typeof isEqual; selection: T } | null>(null)

  const getSnapshot = useCallback(() => {
    const state = store.getState()
    const cached = cache.current
    if (cached !== null && cached.state === state && cached.selector === selector && cached.isEqual === isEqual) {
      return cached.selection
    }
    const selection = selector(state)
    // Keep the old reference when the selection is equal. useSyncExternalStore then skips the render.
    const stable = cached !== null && isEqual(cached.selection, selection) ? cached.selection : selection
    cache.current = { state, selector, isEqual, selection: stable }
    return stable
  }, [store, selector, isEqual])

  return useSyncExternalStore(store.subscribe, getSnapshot, getSnapshot)
}

function pick<K extends StateKey>(keys: readonly K[]) {
  return (state: SimulationStoreState): Pick<SimulationStoreState, K> => {
    const slice = {} as Pick<SimulationStoreState, K>
    keys.forEach(key => {
      slice[key] = state[key]
    })
    return slice
  }
}

const selectTaxConfig = pick(TAX_CONFIG_KEYS)
const selectReturnConfig = pick(RETURN_CONFIG_KEYS)
const selectScenarios = pick(SCENARIO_KEYS)
const selectInflationConfig = pick(INFLATION_CONFIG_KEYS)
const selectSavingsPlan = pick(SAVINGS_PLAN_KEYS)
const selectLifePlanning = pick(LIFE_PLANNING_KEYS)
const selectWithdrawalConfig = pick(WITHDRAWAL_CONFIG_KEYS)
const selectGoalsAndInsurance = pick(GOALS_AND_INSURANCE_KEYS)
const selectSimulationResults = pick(SIMULATION_RESULT_KEYS)

/** Tax settings: tax rates, allowances, church tax and asset class. */
export const useTaxConfig = () => useSimulationSelector(selectTaxConfig)
/** Return settings: return mode, rates, historical index and multi-asset portfolios. */
export const useReturnConfig = () => useSimulationSelector(selectReturnConfig)
/** Black swan and inflation scenarios. */
export const useScenarioConfig = () => useSimulationSelector(selectScenarios)
/** Inflation settings of the savings phase. */
export const useInflationConfig = () => useSimulationSelector(selectInflationConfig)
/** Savings plan: period, plans and the yearly or monthly elements. */
export const useSavingsPlan = () => useSimulationSelector(selectSavingsPlan)
/** End of life, life expectancy, planning mode and the personal data. */
export const useLifePlanning = () => useSimulationSelector(selectLifePlanning)
/**
 * Withdrawal, pension, care cost, alimony and EM-Rente settings (store slice).
 * Not the same as `useWithdrawalConfig` in `~/features/withdrawal`, which builds the withdrawal form handlers.
 */
export const useWithdrawalConfig = () => useSimulationSelector(selectWithdrawalConfig)
/** Financial goals, emergency fund, insurances and benchmark. */
export const useGoalsAndInsurance = () => useSimulationSelector(selectGoalsAndInsurance)
/** Simulation data, loading flag and withdrawal results. */
export const useSimulationResults = () => useSimulationSelector(selectSimulationResults)

/** Return the `update(patch)` action. The function stays the same between renders. */
export function useSimulationUpdate(): SimulationStore['update'] {
  return useSimulationStore().update
}

/** Return stable `setX(value | updater)` setters for every state key without subscribing to state changes. */
export function useSimulationSetters(): SimulationSetters {
  const store = useSimulationStore()
  return useMemo(() => createSetters(store), [store])
}

/** Translate the store state into the configuration of the savings-phase simulation. */
function buildSavingsPlanConfig(state: SimulationStoreState) {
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

/** Return an action that runs the savings-phase simulation using the current store state without subscribing to changes. */
export function usePerformSimulation() {
  const store = useSimulationStore()
  return useCallback(
    async (overwrite: { rendite?: number } = {}) => {
      const state = store.getState()
      const yearToday = new Date().getFullYear()
      store.update({ isLoading: true })
      try {
        const { savings } = runPlan(
          buildSavingsPlanConfig(state),
          {
            yearToday,
            renditeOverride: overwrite.rendite,
            elements: state.sparplanElemente,
            blackSwanReturns: state.blackSwanReturns,
            inflationScenarioRates: state.inflationScenarioRates,
            inflationScenarioReturnModifiers: state.inflationScenarioReturnModifiers,
          },
        )
        store.update({ simulationData: { sparplanElements: savings } })
      } catch (error) {
        logError('Simulation error:', undefined, error instanceof Error ? error : undefined)
      } finally {
        store.update({ isLoading: false })
      }
    },
    [store],
  )
}
