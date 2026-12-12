/**
 * Helper functions for the segmented comparison of useWithdrawalCalculations.
 * The parameter assembly of the other calculations lives in `@domain/engine`.
 */

import type { StatutoryPensionConfig } from '@domain/statutory-pension'
import type { SegmentedComparisonStrategy } from '~/infrastructure/storage/config-storage'
import {
  calculateSegmentedWithdrawal,
  calculateWithdrawalDuration,
  type WithdrawalResultElement,
} from '@domain/withdrawal'
import { createPlanningModeAwareFreibetragPerYear } from '@domain/freibetrag-calculation'
import type { SparplanElement } from '@domain/types/sparplan'
import type { SegmentedWithdrawalConfig } from '@domain/types/withdrawal'

/**
 * Calculate segmented withdrawal for a single comparison strategy
 */
export function calculateSegmentedStrategyResult(
  strategy: SegmentedComparisonStrategy,
  elemente: SparplanElement[],
  steuerlast: number,
  startOfIndependence: number,
  endOfLife: number,
  planningMode: 'individual' | 'couple',
  effectiveStatutoryPensionConfig: StatutoryPensionConfig | null | undefined,
) {
  // Create segmented configuration for this comparison strategy
  const segmentedConfig: SegmentedWithdrawalConfig = {
    segments: strategy.segments,
    taxRate: steuerlast,
    freibetragPerYear: createPlanningModeAwareFreibetragPerYear(
      startOfIndependence + 1,
      endOfLife,
      planningMode || 'individual',
    ),
    statutoryPensionConfig: (effectiveStatutoryPensionConfig as StatutoryPensionConfig) || undefined,
  }

  // Calculate segmented withdrawal for this comparison strategy
  const result = calculateSegmentedWithdrawal(elemente, segmentedConfig)

  // Get final year capital and total withdrawal
  const finalYear = Math.max(...Object.keys(result).map(Number))
  const finalCapital = result[finalYear]?.endkapital || 0

  // Calculate total withdrawal
  const totalWithdrawal = Object.values(result).reduce(
    (sum: number, year: WithdrawalResultElement) => sum + year.entnahme,
    0,
  )
  const totalYears = Object.keys(result).length
  const averageAnnualWithdrawal = totalWithdrawal / totalYears

  // Calculate withdrawal duration
  const duration = calculateWithdrawalDuration(result, startOfIndependence + 1)

  return {
    strategy,
    finalCapital,
    totalWithdrawal,
    averageAnnualWithdrawal,
    duration: duration ? duration : 'unbegrenzt',
    result, // Include full result for detailed analysis
  }
}
