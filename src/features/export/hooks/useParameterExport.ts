import { useCallback, useState } from 'react'
import { runPlan } from '@domain/engine/run-plan'
import { createSetters, useSimulationStore, type SimulationStore } from '~/state'
import type { SimulationContextState } from '~/contexts/SimulationContext'
import { buildPlanConfig } from '~/contexts/hooks/useSimulationExecution'
import { createParameterExport, copyParametersToClipboard, parseParameterImport } from '~/infrastructure/export/parameter-export'
import { loadAllConfigurations } from '~/contexts/hooks/config/loadConfigurationHelpers'
import { createDefaultConfiguration } from '~/contexts/helpers/default-config'

export interface ParameterExportState {
  isExporting: boolean
  lastExportResult: 'success' | 'error' | null
}

function downloadParameterFile(context: SimulationContextState) {
  const blob = new Blob([JSON.stringify(createParameterExport(context), null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'zinszins-simulation-parameter.json'
  link.click()
  URL.revokeObjectURL(url)
}

async function loadParameterFile(file: File, store: SimulationStore) {
  const configuration = parseParameterImport(await file.text())
  loadAllConfigurations(configuration, createDefaultConfiguration(), createSetters(store))
  const state = store.getState()
  const { savings } = runPlan(buildPlanConfig({ ...state, randomSeed: state.randomSeed }), {
    yearToday: new Date().getFullYear(),
    elements: state.sparplanElemente,
    blackSwanReturns: state.blackSwanReturns,
    inflationScenarioRates: state.inflationScenarioRates,
    inflationScenarioReturnModifiers: state.inflationScenarioReturnModifiers,
  })
  store.update({ simulationData: { sparplanElements: savings }, isLoading: false })
}

/**
 * Custom hook for exporting simulation parameters to clipboard
 */
export function useParameterExport() {
  const store = useSimulationStore()
  const [state, setState] = useState<ParameterExportState>({
    isExporting: false,
    lastExportResult: null,
  })

  const exportParameters = useCallback(async () => {
    setState(prev => ({ ...prev, isExporting: true, lastExportResult: null }))

    try {
      const success = await copyParametersToClipboard(store.getState() as unknown as SimulationContextState)
      setState({
        isExporting: false,
        lastExportResult: success ? 'success' : 'error',
      })

      // Clear the result after 3 seconds
      setTimeout(() => {
        setState(prev => ({ ...prev, lastExportResult: null }))
      }, 3000)

      return success
    } catch (_error) {
      setState({
        isExporting: false,
        lastExportResult: 'error',
      })

      // Clear the result after 3 seconds
      setTimeout(() => {
        setState(prev => ({ ...prev, lastExportResult: null }))
      }, 3000)

      return false
    }
  }, [store])

  const exportParametersFile = useCallback(() => {
    downloadParameterFile(store.getState() as unknown as SimulationContextState)
  }, [store])

  const importParametersFile = useCallback(async (file: File) => {
    try {
      await loadParameterFile(file, store)
      return true
    } catch {
      return false
    }
  }, [store])

  return {
    exportParameters,
    exportParametersFile,
    importParametersFile,
    ...state,
  }
}
