/**
 * Hook to handle loading saved scenarios from browser storage
 */

import { useCallback } from 'react'
import type { ExtendedSavedConfiguration } from '../contexts/helpers/config-types'
import { usePerformSimulation, useSimulationSetters } from '~/state'
import { loadAllConfigurations } from '../contexts/hooks/config/loadConfigurationHelpers'
import { createDefaultConfiguration } from '../contexts/helpers/default-config'

/**
 * Hook to load saved scenario configurations
 * Applies configuration directly to simulation store
 */
export function useLoadSavedScenario() {
  const setters = useSimulationSetters()
  const performSimulation = usePerformSimulation()

  const handleLoadScenario = useCallback(
    (configuration: ExtendedSavedConfiguration) => {
      const defaultConfig = createDefaultConfiguration()

      // Use existing configuration loading infrastructure
      // SimulationSetters contains all setters required by loadAllConfigurations
      loadAllConfigurations(configuration, defaultConfig, setters)

      // Trigger recalculation
      setTimeout(() => performSimulation(), 100)
    },
    [setters, performSimulation],
  )

  return { handleLoadScenario }
}
