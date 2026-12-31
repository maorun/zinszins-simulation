import { useMemo } from 'react'
import { getGrundfreibetragForPlanningMode } from '@domain/steuer'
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
  const { grundfreibetragAktiv, grundfreibetragBetrag: manualBetrag, grundfreibetragManuell } = useTaxConfig()
  const { withdrawalMultiAssetConfig } = useReturnConfig()
  const { endOfLife, planningMode, birthYear, spouse } = useLifePlanning()
  // The explanation dialogs show one amount. In the official mode this is the value of the latest tax year.
  // The engine uses the same value for each year from the latest tax year on, which covers the future withdrawal years.
  const grundfreibetragBetrag = grundfreibetragManuell
    ? manualBetrag
    : getGrundfreibetragForPlanningMode(planningMode ?? 'individual')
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
