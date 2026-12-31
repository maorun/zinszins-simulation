import type { SparplanElement } from '@domain/types/sparplan'
import type { SegmentedWithdrawalConfig, WithdrawalSegment } from '@domain/types/withdrawal'
import type { WithdrawalResult } from './types'
import { calculateWithdrawal } from './yearly-processor'

function createRefilledCashLayer(year: number, amount: number): SparplanElement {
  return {
    start: new Date(year, 0, 1),
    type: 'einmalzahlung',
    gewinn: 0,
    einzahlung: amount,
    simulation: {
      [year]: {
        startkapital: amount,
        zinsen: 0,
        endkapital: amount,
        bezahlteSteuer: 0,
        genutzterFreibetrag: 0,
        vorabpauschale: 0,
        vorabpauschaleAccumulated: 0,
      },
    },
  }
}

function getNetRefilledCashForSegment(segment: WithdrawalSegment, segmentResultData: WithdrawalResult): number {
  const lastYearOfSegment = Object.keys(segmentResultData)
    .map(Number)
    .sort((a, b) => b - a)[0]
  if (lastYearOfSegment === undefined || segment.strategy !== 'bucket_strategie') {
    return 0
  }

  const lastYearResult = segmentResultData[lastYearOfSegment]
  if (lastYearResult.cashCushionEnd === undefined) {
    return 0
  }

  const initialCashCushion = segment.bucketConfig?.initialCashCushion ?? 0
  return Math.max(0, lastYearResult.cashCushionEnd - initialCashCushion)
}

function finalizeSegmentLayers(
  segment: WithdrawalSegment,
  segmentResultData: WithdrawalResult,
  finalLayers: SparplanElement[],
): { nextLayers: SparplanElement[]; shouldStop: boolean } {
  const lastYearOfSegment = Object.keys(segmentResultData)
    .map(Number)
    .sort((a, b) => b - a)[0]
  if (lastYearOfSegment === undefined) {
    return { nextLayers: finalLayers, shouldStop: false }
  }

  const netRefilledCash = getNetRefilledCashForSegment(segment, segmentResultData)
  const nextLayers =
    netRefilledCash > 0 ? [...finalLayers, createRefilledCashLayer(segment.endYear, netRefilledCash)] : finalLayers
  const shouldStop = segmentResultData[lastYearOfSegment].endkapital + netRefilledCash <= 0

  return { nextLayers, shouldStop }
}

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
    const { nextLayers, shouldStop } = finalizeSegmentLayers(segment, segmentResultData, finalLayers)
    currentLayers = nextLayers

    if (shouldStop) {
      break
    }
  }

  return result
}
