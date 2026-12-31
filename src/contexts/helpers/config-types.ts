import type { BasiszinsConfiguration } from '~/infrastructure/api/bundesbank-api'
import type { StatutoryPensionConfig, CoupleStatutoryPensionConfig } from '@domain/statutory-pension'
import type { CareCostConfiguration } from '@domain/care-cost-simulation'
import type { FinancialGoal } from '@domain/financial-goals'
import type { EmergencyFundConfig } from '@domain/emergency-fund'
import type { WithdrawalConfiguration } from '~/infrastructure/storage/config-storage'
import type { AssetClass } from '@domain/asset-class'
import type { AlimonyConfig } from '@domain/alimony'
import type { EMRenteConfig } from '@domain/em-rente'
import type { ReturnMode } from '@domain/types/returns'
import type { Sparplan, SparplanElement } from '@domain/types/sparplan'
import type { SimulationAnnualType } from '@domain/types/simulation'
import type { SimulationConfig } from '@domain/types/simulation-config'

/**
 * Extended SparplanElement with additional fields for simulation results
 */
export type ExtendedSparplanElement = SparplanElement & {
  gesamtkapitalNachSteuern: number
}

/**
 * Simulation result data structure
 * Using flexible typing to maintain backward compatibility with existing code
 * that expects various additional fields on simulation elements
 */
export interface SimulationData {
  sparplanElements: SparplanElement[]
  data?: ExtendedSparplanElement[] // Legacy compatibility - some components expect this alias with additional fields
}

export type { ExtendedSavedConfiguration } from '../../domain/types/configuration'

/**
 * SimulationConfig with the fields that createDefaultConfiguration() always sets.
 * The type derives from SimulationConfig. It adds no new field.
 */
export type DefaultConfiguration = SimulationConfig &
  Required<
    Pick<
      SimulationConfig,
      | 'basiszinsConfiguration'
      | 'steuerReduzierenEndkapitalSparphase'
      | 'steuerReduzierenEndkapitalEntspharphase'
      | 'grundfreibetragAktiv'
      | 'grundfreibetragBetrag'
      | 'grundfreibetragManuell'
      | 'personalTaxRate'
      | 'guenstigerPruefungAktiv'
      | 'historicalIndex'
      | 'inflationAktivSparphase'
      | 'inflationsrateSparphase'
      | 'inflationAnwendungSparphase'
      | 'lifeExpectancyTable'
      | 'planningMode'
      | 'expectedLifespan'
    >
  >

/**
 * State setters interface for configuration loading
 */
export interface ConfigurationSetters {
  setRendite: (value: number) => void
  setSteuerlast: (value: number) => void
  setTeilfreistellungsquote: (value: number) => void
  setFreibetragPerYear: (value: { [year: number]: number }) => void
  setBasiszinsConfiguration: (value: BasiszinsConfiguration) => void
  setSteuerReduzierenEndkapitalSparphase: (value: boolean) => void
  setSteuerReduzierenEndkapitalEntspharphase: (value: boolean) => void
  setGrundfreibetragAktiv: (value: boolean) => void
  setGrundfreibetragBetrag: (value: number) => void
  setGrundfreibetragManuell: (value: boolean) => void
  setPersonalTaxRate: (value: number) => void
  setGuenstigerPruefungAktiv: (value: boolean) => void
  setAssetClass: (value: AssetClass) => void
  setCustomTeilfreistellungsquote: (value: number) => void
  setReturnMode: (value: ReturnMode) => void
  setAverageReturn: (value: number) => void
  setStandardDeviation: (value: number) => void
  setRandomSeed: (value: number | undefined) => void
  setVariableReturns: (value: Record<number, number>) => void
  setHistoricalIndex: (value: string) => void
  setInflationAktivSparphase: (value: boolean) => void
  setInflationsrateSparphase: (value: number) => void
  setInflationAnwendungSparphase: (value: 'sparplan' | 'gesamtmenge') => void
  setStartEnd: (value: [number, number]) => void
  setSparplan: (value: Sparplan[]) => void
  setSimulationAnnual: (value: SimulationAnnualType) => void
  setSparplanElemente: (value: SparplanElement[]) => void
  setEndOfLife: (value: number) => void
  setLifeExpectancyTable: (value: 'german_2020_22' | 'german_male_2020_22' | 'german_female_2020_22' | 'custom') => void
  setCustomLifeExpectancy: (value: number | undefined) => void
  setPlanningMode: (value: 'individual' | 'couple') => void
  setGender: (value: 'male' | 'female' | undefined) => void
  setSpouse: (value: { birthYear?: number; gender: 'male' | 'female' } | undefined) => void
  setBirthYear: (value: number | undefined) => void
  setExpectedLifespan: (value: number | undefined) => void
  setUseAutomaticCalculation: (value: boolean) => void
  setWithdrawalConfig: (value: WithdrawalConfiguration | null) => void
  setStatutoryPensionConfig: (value: StatutoryPensionConfig | null) => void
  setCoupleStatutoryPensionConfig: (value: CoupleStatutoryPensionConfig | null) => void
  setCareCostConfiguration: (value: CareCostConfiguration) => void
  setFinancialGoals: (value: FinancialGoal[]) => void
  setEmergencyFundConfig: (value: EmergencyFundConfig) => void
  setAlimonyConfig: (value: AlimonyConfig) => void
  setEMRenteConfig: (value: EMRenteConfig | null) => void
}
