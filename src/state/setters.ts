import { ALL_STATE_KEYS, type SimulationStoreState, type StateKey } from './simulation-state'
import type { SimulationStore, StateUpdater } from './simulation-store'

type SetterName<K extends string> = K extends 'emRenteConfig' ? 'setEMRenteConfig' : `set${Capitalize<K>}`

/** One `setX(value | updater)` function for each state key. This is the shape of the former `useState` setters. */
export type SimulationSetters = {
  [K in StateKey as SetterName<K>]: (value: StateUpdater<SimulationStoreState[K]>) => void
}

function setterName(key: string): string {
  // Keep the historic spelling of setEMRenteConfig
  if (key === 'emRenteConfig') return 'setEMRenteConfig'
  return `set${key.charAt(0).toUpperCase()}${key.slice(1)}`
}

/** Create the setters of a store. Call it once for each store. The functions stay the same. */
export function createSetters(store: SimulationStore): SimulationSetters {
  const setters: Record<string, (value: unknown) => void> = {}
  ALL_STATE_KEYS.forEach(key => {
    setters[setterName(key)] = value => store.set(key, value as never)
  })
  return setters as unknown as SimulationSetters
}
