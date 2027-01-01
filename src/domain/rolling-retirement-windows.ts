import { getHistoricalIndex, type HistoricalDataPoint } from './historical-data'

export interface RollingRetirementWindowsInput {
  indexId: 'dax' | 'sp500' | 'msci-world'
  initialCapital: number
  annualWithdrawal: number
  inflationRate: number
  windowYears: number
}

export interface RollingWindowResult {
  startYear: number
  survived: boolean
  depletionYear: number | null
  yearsLasted: number
  endingWealth: number
  firstYearReturn: number
}

export interface RollingRetirementWindowsSummary {
  indexId: string
  indexName: string
  windowYears: number
  windowCount: number
  survivedCount: number
  survivalRatePercent: number
  worstWindow: RollingWindowResult
  medianWindow: RollingWindowResult
  bestWindow: RollingWindowResult
  windows: RollingWindowResult[]
}

export function createDefaultRollingRetirementWindowsInput(): RollingRetirementWindowsInput {
  return {
    indexId: 'msci-world',
    initialCapital: 500_000,
    annualWithdrawal: 20_000,
    inflationRate: 0.02,
    windowYears: 30,
  }
}

function simulateSingleWindow(
  data: HistoricalDataPoint[],
  startIdx: number,
  input: RollingRetirementWindowsInput,
  windowYears: number,
): RollingWindowResult {
  let balance = Math.max(0, input.initialCapital)
  const baseWithdrawal = Math.max(0, input.annualWithdrawal)
  const inflation = Math.max(0, input.inflationRate)
  let depletionYear: number | null = null
  let yearsLasted = windowYears

  for (let step = 0; step < windowYears; step++) {
    const point = data[(startIdx + step) % data.length]
    const withdrawal = baseWithdrawal * Math.pow(1 + inflation, step)
    if (balance <= withdrawal) {
      depletionYear = data[startIdx].year + step
      yearsLasted = step
      balance = 0
      break
    }
    balance = Math.max(0, (balance - withdrawal) * (1 + point.return))
  }

  return {
    startYear: data[startIdx].year,
    survived: depletionYear === null,
    depletionYear,
    yearsLasted,
    endingWealth: balance,
    firstYearReturn: data[startIdx].return,
  }
}

export function calculateRollingRetirementWindows(
  input: RollingRetirementWindowsInput,
): RollingRetirementWindowsSummary {
  const index = getHistoricalIndex(input.indexId) ?? getHistoricalIndex('msci-world')
  if (!index || index.data.length === 0) {
    throw new Error(`Historical index not found: ${input.indexId}`)
  }

  const windowYears = Math.min(35, Math.max(20, Math.floor(input.windowYears)))
  const sortedData = [...index.data].sort((a, b) => a.year - b.year)
  const windows = sortedData.map((_, idx) => simulateSingleWindow(sortedData, idx, input, windowYears))

  const ranked = [...windows].sort((a, b) => {
    if (a.endingWealth !== b.endingWealth) return a.endingWealth - b.endingWealth
    return a.yearsLasted - b.yearsLasted
  })
  const survivedCount = windows.filter((w) => w.survived).length

  return {
    indexId: index.id,
    indexName: index.name,
    windowYears,
    windowCount: windows.length,
    survivedCount,
    survivalRatePercent: (survivedCount / windows.length) * 100,
    worstWindow: ranked[0],
    medianWindow: ranked[Math.floor(ranked.length / 2)],
    bestWindow: ranked[ranked.length - 1],
    windows,
  }
}
