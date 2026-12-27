import { useMemo } from 'react'
import {
  useTaxConfig,
  useReturnConfig,
  useLifePlanning,
  useWithdrawalConfig as useWithdrawalConfigSlice,
  useSimulationUpdate,
  type SimulationStoreState,
} from '~/state'
import { useWithdrawalConfig } from './useWithdrawalConfig'
import { useWithdrawalConfigValues } from './useWithdrawalConfigValues'

function useEntnahmeSimulationSlice() {
  const { grundfreibetragAktiv, grundfreibetragBetrag } = useTaxConfig()
  const { withdrawalMultiAssetConfig } = useReturnConfig()
  const { endOfLife, planningMode, birthYear, spouse } = useLifePlanning()
  const { coupleStatutoryPensionConfig } = useWithdrawalConfigSlice()
  const update = useSimulationUpdate()

  return useMemo(
    () => ({
      grundfreibetragAktiv,
      grundfreibetragBetrag,
      withdrawalMultiAssetConfig,
      setWithdrawalMultiAssetConfig: (config: SimulationStoreState['withdrawalMultiAssetConfig']) =>
        update({ withdrawalMultiAssetConfig: config }),
      endOfLife,
      planningMode,
      birthYear,
      spouse,
      coupleStatutoryPensionConfig,
      setCoupleStatutoryPensionConfig: (config: SimulationStoreState['coupleStatutoryPensionConfig']) =>
        update({ coupleStatutoryPensionConfig: config }),
    }),
    [
      grundfreibetragAktiv,
      grundfreibetragBetrag,
      withdrawalMultiAssetConfig,
      endOfLife,
      planningMode,
      birthYear,
      spouse,
      coupleStatutoryPensionConfig,
      update,
    ],
  )
}

export function useEntnahmeConfigHooks() {
  const {
    currentConfig,
    updateConfig,
    updateFormValue,
    updateComparisonStrategy,
    updateSegmentedComparisonStrategy,
    addSegmentedComparisonStrategy,
    removeSegmentedComparisonStrategy,
  } = useWithdrawalConfig()

  const configValues = useWithdrawalConfigValues(currentConfig)
  const simulationContext = useEntnahmeSimulationSlice()

  return {
    currentConfig,
    updateConfig,
    updateFormValue,
    updateComparisonStrategy,
    updateSegmentedComparisonStrategy,
    addSegmentedComparisonStrategy,
    removeSegmentedComparisonStrategy,
    configValues,
    simulationContext,
  }
}
