export type {
  WithdrawalStrategy,
  InflationConfig,
  WithdrawalResultElement,
  WithdrawalResult,
  MonthlyWithdrawalConfig,
  DynamicWithdrawalConfig,
  BucketSubStrategy,
  BucketStrategyConfig,
  RMDConfig,
  KapitalerhaltConfig,
  KapitalverzehrConfig,
  SteueroptimierteEntnahmeConfig,
  CalculateWithdrawalParams,
} from './withdrawal/types'

export { getTotalCapitalAtYear } from './withdrawal/layers'
export { calculateIncomeTax } from './withdrawal/income-tax'
export { calculateWithdrawal, calculateWithdrawalDuration } from './withdrawal/yearly-processor'
export { calculateSegmentedWithdrawal } from './withdrawal/segmented'
