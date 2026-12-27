import type { SparplanElement } from '@domain/types/sparplan'
import type { SegmentedWithdrawalConfig, WithdrawalSegment } from '@domain/types/withdrawal'
import type { WithdrawalResult } from './types'
import { calculateWithdrawal } from './yearly-processor'

export function calculateSegmentedWithdrawal(
  elements: SparplanElement[],
  segmentedConfig: SegmentedWithdrawalConfig,
): WithdrawalResult {
  const result: WithdrawalResult = {}
  let currentLayers: SparplanElement[] = elements

  const sortedSegments = [...segmentedConfig.segments].sort(
    (a: WithdrawalSegment, b: WithdrawalSegment) => a.startYear - b.startYear,
  )

  for (const segment of sortedSegments) {
    const { result: segmentResultData, finalLayers } = calculateWithdrawal({
      elements: currentLayers,
      startYear: segment.startYear,
      endYear: segment.endYear,
      strategy: segment.strategy,
      withdrawalFrequency: segment.withdrawalFrequency,
      returnConfig: segment.returnConfig,
      taxRate: segmentedConfig.taxRate,
      teilfreistellungsquote: 0.3, // Assuming default, should be passed in config
      freibetragPerYear: segmentedConfig.freibetragPerYear,
      steuerReduzierenEndkapital: segment.steuerReduzierenEndkapital ?? true,
      monthlyConfig: segment.monthlyConfig,
      customPercentage: segment.customPercentage,

      kirchensteuerAktiv: segmentedConfig.kirchensteuerAktiv ?? false,
      kirchensteuersatz: segmentedConfig.kirchensteuersatz ?? 9,
      inflationConfig: segment.inflationConfig,
      dynamicConfig: segment.dynamicConfig,
      bucketConfig: segment.bucketConfig,
      rmdConfig: segment.rmdConfig,
      steueroptimierteEntnahmeConfig: segment.steuerOptimierteConfig,
      statutoryPensionConfig: segmentedConfig.statutoryPensionConfig,
    })

    Object.assign(result, segmentResultData)
    currentLayers = finalLayers

    const lastYearOfSegment = Object.keys(segmentResultData)
      .map(Number)
      .sort((a, b) => b - a)[0]
    if (lastYearOfSegment && segmentResultData[lastYearOfSegment].endkapital <= 0) {
      break
    }
  }

  return result
}
