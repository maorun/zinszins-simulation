import { useMemo } from 'react'
import type { WithdrawalConfiguration } from '~/infrastructure/storage/config-storage'
import { useSimulation } from '~/contexts/useSimulation'
import { convertCoupleToLegacyConfig } from '@domain/engine/withdrawal-params'
import { useWithdrawalData } from './useWithdrawalData'
import { useComparisonResults } from '~/features/comparison/hooks/useComparisonResults'
import { useSegmentedComparisonResults } from '~/features/comparison/hooks/useSegmentedComparisonResults'
import type { SparplanElement } from '@domain/types/sparplan'

export function useWithdrawalCalculations(
  elemente: SparplanElement[],
  startOfIndependence: number,
  currentConfig: WithdrawalConfiguration,
  steuerlast: number,
  teilfreistellungsquote: number,
) {
  const {
    planningMode,
    // spouse - used indirectly in couple planning calculations
    statutoryPensionConfig,
    coupleStatutoryPensionConfig,
  } = useSimulation()
  // Convert couple statutory pension config to legacy format for withdrawal calculations
  // Performance optimization: useMemo prevents unnecessary recalculation when dependencies haven't changed.
  // This is particularly important as conversion is used in multiple downstream calculations.
  const effectiveStatutoryPensionConfig = useMemo(() => {
    // Prefer couple config if available, fallback to legacy config
    return coupleStatutoryPensionConfig
      ? convertCoupleToLegacyConfig({
          coupleConfig: coupleStatutoryPensionConfig,
          planningMode,
        })
      : statutoryPensionConfig
  }, [coupleStatutoryPensionConfig, statutoryPensionConfig, planningMode])

  const withdrawalData = useWithdrawalData(
    elemente,
    startOfIndependence,
    currentConfig,
    steuerlast,
    teilfreistellungsquote,
    effectiveStatutoryPensionConfig,
  )

  const comparisonResults = useComparisonResults(
    elemente,
    startOfIndependence,
    currentConfig,
    steuerlast,
    teilfreistellungsquote,
    effectiveStatutoryPensionConfig,
    withdrawalData,
  )

  const segmentedComparisonResults = useSegmentedComparisonResults(
    elemente,
    startOfIndependence,
    currentConfig,
    steuerlast,
    effectiveStatutoryPensionConfig,
    withdrawalData,
  )

  return { withdrawalData, comparisonResults, segmentedComparisonResults }
}
