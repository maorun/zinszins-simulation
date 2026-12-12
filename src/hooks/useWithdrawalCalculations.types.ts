/**
 * Type definitions for useWithdrawalCalculations hook
 */

import type { WithdrawalConfiguration } from '~/infrastructure/storage/config-storage'
import type { StatutoryPensionConfig } from '@domain/statutory-pension'

export type {
  BuildWithdrawalReturnConfigParams,
  CalculateComparisonStrategyParams,
  ConvertCoupleToLegacyConfigParams,
} from '@domain/engine/withdrawal-params'
export type { ComparisonStrategyResult } from '@domain/engine/comparison'

/**
 * Parameters for calculating a segmented comparison strategy
 */
export interface CalculateSegmentedComparisonParams {
  strategy: WithdrawalConfiguration['segmentedComparisonStrategies'][0]
  elements: Array<import('@domain/types/sparplan').SparplanElement>
  startOfIndependence: number
  endOfLife: number
  steuerlast: number
  planningMode: 'individual' | 'couple'
  effectiveStatutoryPensionConfig: StatutoryPensionConfig | null
}

/**
 * Result from calculating a segmented comparison strategy
 */
export interface SegmentedComparisonResult {
  strategy: WithdrawalConfiguration['segmentedComparisonStrategies'][0]
  finalCapital: number
  totalWithdrawal: number
  averageAnnualWithdrawal: number
  duration: number | 'unbegrenzt' | 'Fehler'
  result: Record<number, unknown>
}

/**
 * Type definition for the return value of useWithdrawalData hook
 */
export type WithdrawalData = {
  startingCapital: number
  withdrawalArray: Array<import('@domain/withdrawal').WithdrawalResultElement & { year: number }>
  withdrawalResult: import('@domain/withdrawal').WithdrawalResult | null
  duration: number | null | string
} | null
