import { useMemo, useState, type ReactNode } from 'react'
import { createInitialState, createSimulationStore, SimulationStoreContext } from '~/state'
import type { ExtendedSavedConfiguration } from './helpers/config-types'
import { createDefaultConfiguration } from './helpers/default-config'
import { useSimulationState } from './hooks/useSimulationState'
import { useInitialConfiguration } from './hooks/useInitialConfiguration'
import { useSimulationOrchestration } from './hooks/useSimulationOrchestration'

export const SimulationProvider = ({ children }: { children: ReactNode }) => {
  // Default configuration
  const defaultConfig = useMemo(() => createDefaultConfiguration(), [])

  // Load initial configuration from storage or profiles
  const initialConfig = useInitialConfiguration(defaultConfig)
  const extendedInitialConfig = initialConfig as ExtendedSavedConfiguration

  // One store for each provider. The store holds the whole state. The slice hooks in `~/state` read it directly.
  const [store] = useState(() =>
    createSimulationStore(createInitialState({ initialConfig, extendedInitialConfig, defaultConfig })),
  )
  const state = useSimulationState(store)

  // Use orchestration hook to manage configuration, simulation, and effects
  useSimulationOrchestration(defaultConfig, state)

  return <SimulationStoreContext.Provider value={store}>{children}</SimulationStoreContext.Provider>
}
