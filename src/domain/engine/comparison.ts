/**
 * Withdrawal calculation for one comparison strategy.
 * The parameters come from `withdrawal-params.ts`, like the parameters of `runPlan`.
 */

import { calculateWithdrawal, calculateWithdrawalDuration, type WithdrawalResult } from '@domain/withdrawal'
import type { ReturnConfiguration } from '@domain/types/returns'
import type { ComparisonStrategy } from '@domain/types/withdrawal'
import { buildComparisonWithdrawalParams, type CalculateComparisonStrategyParams } from './withdrawal-params'
import { logError } from '../../utils/logger'

export interface ComparisonStrategyResult {
  strategy: ComparisonStrategy
  finalCapital: number
  totalWithdrawal: number
  averageAnnualWithdrawal: number
  duration: number | 'unbegrenzt' | 'Fehler'
}

/**
 * Calculate metrics from withdrawal result
 */
function calculateWithdrawalMetrics(result: WithdrawalResult, startOfIndependence: number) {
  const finalYear = Math.max(...Object.keys(result).map(Number))
  const finalCapital = result[finalYear]?.endkapital || 0

  const totalWithdrawal = Object.values(result).reduce((sum, year) => sum + year.entnahme, 0)
  const totalYears = Object.keys(result).length
  const averageAnnualWithdrawal = totalWithdrawal / totalYears

  const calculatedDuration = calculateWithdrawalDuration(result, startOfIndependence + 1)
  const duration: number | 'unbegrenzt' = calculatedDuration ?? 'unbegrenzt'

  return { finalCapital, totalWithdrawal, averageAnnualWithdrawal, duration }
}

/**
 * Calculate a single comparison strategy and return its results
 */
export function calculateComparisonStrategy(params: CalculateComparisonStrategyParams): ComparisonStrategyResult {
  const { strategy, startOfIndependence } = params

  const returnConfig: ReturnConfiguration = {
    mode: 'fixed',
    fixedRate: strategy.rendite / 100,
  }

  try {
    const { result } = calculateWithdrawal(buildComparisonWithdrawalParams(params, returnConfig))
    return { strategy, ...calculateWithdrawalMetrics(result, startOfIndependence) }
  } catch (error) {
    logError(
      `Error calculating withdrawal for strategy ${strategy.name}:`,
      'comparison',
      error instanceof Error ? error : undefined,
    )
    return {
      strategy,
      finalCapital: 0,
      totalWithdrawal: 0,
      averageAnnualWithdrawal: 0,
      duration: 'Fehler',
    }
  }
}
