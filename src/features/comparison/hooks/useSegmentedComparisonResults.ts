import { useMemo } from 'react'
import type { SegmentedComparisonStrategy, WithdrawalConfiguration } from '~/infrastructure/storage/config-storage'
import { useSimulation } from '../../../contexts/useSimulation'
import type { StatutoryPensionConfig } from '@domain/statutory-pension'
import type { WithdrawalData } from '../../withdrawal/hooks/useWithdrawalCalculations.types'
import { calculateSegmentedStrategyResult } from '../../withdrawal/hooks/useWithdrawalCalculations.helpers'
import type { SparplanElement } from '@domain/types/sparplan'
import { logError } from '../../../utils/logger'

function safelyCalculateSegmentedStrategy(
  strategy: SegmentedComparisonStrategy,
  elemente: SparplanElement[],
  steuerlast: number,
  startOfIndependence: number,
  endOfLife: number,
  planningMode: 'individual' | 'couple',
  effectiveStatutoryPensionConfig: StatutoryPensionConfig | null | undefined,
) {
  try {
    return calculateSegmentedStrategyResult(
      strategy,
      elemente,
      steuerlast,
      startOfIndependence,
      endOfLife,
      planningMode,
      effectiveStatutoryPensionConfig,
    )
  } catch (error) {
    logError(
      `Error calculating segmented withdrawal for strategy ${strategy.name}:`,
      'useSegmentedComparisonResults',
      error instanceof Error ? error : undefined,
    )
    return {
      strategy,
      finalCapital: 0,
      totalWithdrawal: 0,
      averageAnnualWithdrawal: 0,
      duration: 'Fehler',
      result: {},
    }
  }
}

export function useSegmentedComparisonResults(
  elemente: SparplanElement[],
  startOfIndependence: number,
  currentConfig: WithdrawalConfiguration,
  steuerlast: number,
  effectiveStatutoryPensionConfig: StatutoryPensionConfig | null | undefined,
  withdrawalData: WithdrawalData,
) {
  const { endOfLife, planningMode } = useSimulation()
  const { useSegmentedComparisonMode, segmentedComparisonStrategies } = currentConfig

  return useMemo(() => {
    if (!useSegmentedComparisonMode || !withdrawalData) return []
    return (segmentedComparisonStrategies || []).map(strategy =>
      safelyCalculateSegmentedStrategy(
        strategy,
        elemente,
        steuerlast,
        startOfIndependence,
        endOfLife,
        planningMode || 'individual',
        effectiveStatutoryPensionConfig,
      ),
    )
  }, [
    useSegmentedComparisonMode,
    withdrawalData,
    segmentedComparisonStrategies,
    elemente,
    startOfIndependence,
    endOfLife,
    steuerlast,
    planningMode,
    effectiveStatutoryPensionConfig,
  ])
}
