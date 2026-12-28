import type { SimulationStoreState } from '~/state'
import type { WithdrawalResult } from '@domain/withdrawal'
import type { SparplanElement } from '@domain/types/sparplan'

/**
 * Shared types for simulation data export
 */

export interface SavingsData {
  sparplanElements: SparplanElement[]
}

export interface ExportData {
  savingsData?: SavingsData
  withdrawalData?: WithdrawalResult
  context: SimulationStoreState
}
