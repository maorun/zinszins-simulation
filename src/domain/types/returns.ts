export type RandomReturnConfig = {
  averageReturn: number // Average annual return (e.g., 0.07 for 7%)
  standardDeviation?: number // Standard deviation (default: 0.15 for 15%)
  seed?: number // Random seed for reproducible results
}

export type ReturnMode = 'fixed' | 'random' | 'variable' | 'historical' | 'multiasset'

export type HistoricalReturnConfig = {
  indexId: string // ID of the historical index (e.g., 'dax', 'sp500')
  startYear?: number // Optional: override start year for backtesting period
  endYear?: number // Optional: override end year for backtesting period
}

export type VariableReturnConfig = {
  yearlyReturns: Record<number, number> // Map of year to return rate
}

export type ReturnConfiguration = {
  mode: ReturnMode
  fixedRate?: number // Used when mode is 'fixed'
  randomConfig?: RandomReturnConfig // Used when mode is 'random'
  variableConfig?: VariableReturnConfig // Used when mode is 'variable'
  historicalConfig?: HistoricalReturnConfig // Used when mode is 'historical'
  multiAssetConfig?: import('../../../helpers/multi-asset-portfolio').MultiAssetPortfolioConfig // Used when mode is 'multiasset'
}
