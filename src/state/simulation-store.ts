import { ALL_STATE_KEYS, type SimulationStoreState, type StateKey } from './simulation-state'

const KNOWN_KEYS: ReadonlySet<string> = new Set(ALL_STATE_KEYS)

export type StateUpdater<T> = T | ((previous: T) => T)

export interface SimulationStore {
  /** Return the current state. The object stays the same until a value changes. */
  getState: () => SimulationStoreState
  /** Add a listener. Return the function that removes it. */
  subscribe: (listener: () => void) => () => void
  /** Merge a patch into the state. A patch with only equal values changes nothing and notifies nobody. */
  update: (patch: Partial<SimulationStoreState>) => void
  /** Set one value, or compute it from the previous value. */
  set: <K extends StateKey>(key: K, value: StateUpdater<SimulationStoreState[K]>) => void
}

/**
 * Compare two objects for equal keys and equal values (`Object.is`).
 * Use it to keep the result of a selector stable.
 */
export function shallowEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true
  if (typeof a !== 'object' || a === null || typeof b !== 'object' || b === null) return false
  const keysA = Object.keys(a)
  const keysB = Object.keys(b)
  if (keysA.length !== keysB.length) return false
  return keysA.every(
    key =>
      Object.prototype.hasOwnProperty.call(b, key) &&
      Object.is((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key]),
  )
}

/**
 * Create a small external store for `useSyncExternalStore`.
 * The state is immutable. Each change creates a new state object.
 */
export function createSimulationStore(initialState: SimulationStoreState): SimulationStore {
  let state = initialState
  const listeners = new Set<() => void>()

  const getState = () => state

  const subscribe = (listener: () => void) => {
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  }

  /** Call each listener. One failing listener must not stop the others. Throw all errors at the end. */
  const notify = () => {
    const errors: unknown[] = []
    // Copy the listeners. A listener can unsubscribe while this loop runs.
    Array.from(listeners).forEach(listener => {
      try {
        listener()
      } catch (error) {
        errors.push(error)
      }
    })
    if (errors.length === 1) throw errors[0]
    if (errors.length > 1) throw new AggregateError(errors, 'Several store listeners failed')
  }

  const update = (patch: Partial<SimulationStoreState>) => {
    // Ignore keys outside of the state. The type forbids them, but a cast can pass one.
    const keys = (Object.keys(patch) as StateKey[]).filter(key => KNOWN_KEYS.has(key))
    const changed = keys.some(key => !Object.is(state[key], patch[key]))
    if (!changed) return
    const next = { ...state }
    keys.forEach(key => {
      Object.assign(next, { [key]: patch[key] })
    })
    state = next
    notify()
  }

  const set: SimulationStore['set'] = (key, value) => {
    const next =
      typeof value === 'function'
        ? (value as (previous: SimulationStoreState[typeof key]) => SimulationStoreState[typeof key])(state[key])
        : value
    update({ [key]: next } as Partial<SimulationStoreState>)
  }

  return { getState, subscribe, update, set }
}
