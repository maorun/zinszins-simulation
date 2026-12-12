import { useMemo, useSyncExternalStore } from 'react'
import { createSetters, type SimulationStore } from '~/state'

/**
 * Read the whole store and add the setters.
 * The result has the shape of the former `useState` composition: the values and one setter for each value.
 * Only `SimulationProvider` uses it. The consumers use `useSimulation()` or a selector hook.
 */
export function useSimulationState(store: SimulationStore) {
  const values = useSyncExternalStore(store.subscribe, store.getState, store.getState)
  const setters = useMemo(() => createSetters(store), [store])
  return useMemo(() => ({ ...values, ...setters }), [values, setters])
}
