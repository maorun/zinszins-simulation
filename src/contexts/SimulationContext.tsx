import { useMemo, useState, type ReactNode } from 'react'
import type { WithdrawalResult } from '@domain/withdrawal'
import { SimulationContext } from './SimulationContextValue'
import { createInitialState, createSimulationStore, SimulationStoreContext } from '~/state'
import type { SavedConfiguration, WithdrawalConfiguration } from '~/infrastructure/storage/config-storage'
import type { BasiszinsConfiguration } from '../services/bundesbank-api'
import type { StatutoryPensionConfig, CoupleStatutoryPensionConfig } from '@domain/statutory-pension'
import type { CareCostConfiguration } from '@domain/care-cost-simulation'
import type { FinancialGoal } from '@domain/financial-goals'
import type { EmergencyFundConfig } from '@domain/emergency-fund'
import type { TermLifeInsuranceConfig } from '@domain/term-life-insurance'
import type { ExtendedSavedConfiguration, SimulationData } from './helpers/config-types'
import { createDefaultConfiguration } from './helpers/default-config'
import { useSimulationState } from './hooks/useSimulationState'
import { useInitialConfiguration } from './hooks/useInitialConfiguration'
import { useSimulationOrchestration } from './hooks/useSimulationOrchestration'
import { useSimulationContextValue } from './hooks/useSimulationContextValue'
import type { AssetClass } from '@domain/asset-class'
import type { BankAccount } from '@domain/freistellungsauftrag-optimization'
import type { ReturnMode } from '@domain/types/returns'
import type { Sparplan, SparplanElement } from '@domain/types/sparplan'
import type { SimulationAnnualType } from '@domain/types/simulation'

export interface SimulationContextState {
  rendite: number
  setRendite: (rendite: number) => void
  steuerlast: number
  setSteuerlast: (steuerlast: number) => void
  teilfreistellungsquote: number
  setTeilfreistellungsquote: (teilfreistellungsquote: number) => void
  // Asset class configuration
  assetClass: AssetClass
  setAssetClass: (assetClass: AssetClass) => void
  customTeilfreistellungsquote: number
  setCustomTeilfreistellungsquote: (customTeilfreistellungsquote: number) => void
  freibetragPerYear: { [year: number]: number }
  setFreibetragPerYear: (freibetragPerYear: { [year: number]: number }) => void
  // Basiszins configuration for Vorabpauschale calculation
  basiszinsConfiguration: BasiszinsConfiguration
  setBasiszinsConfiguration: (basiszinsConfiguration: BasiszinsConfiguration) => void
  // Phase-specific tax reduction settings
  steuerReduzierenEndkapitalSparphase: boolean
  setSteuerReduzierenEndkapitalSparphase: (steuerReduzierenEndkapitalSparphase: boolean) => void
  steuerReduzierenEndkapitalEntspharphase: boolean
  setSteuerReduzierenEndkapitalEntspharphase: (steuerReduzierenEndkapitalEntspharphase: boolean) => void
  // Grundfreibetrag settings
  grundfreibetragAktiv: boolean
  setGrundfreibetragAktiv: (grundfreibetragAktiv: boolean) => void
  grundfreibetragBetrag: number
  setGrundfreibetragBetrag: (grundfreibetragBetrag: number) => void
  // Personal income tax rate for Günstigerprüfung
  personalTaxRate: number
  setPersonalTaxRate: (personalTaxRate: number) => void
  // Enable/disable Günstigerprüfung (automatic tax optimization)
  guenstigerPruefungAktiv: boolean
  setGuenstigerPruefungAktiv: (guenstigerPruefungAktiv: boolean) => void
  // Church tax (Kirchensteuer) configuration
  kirchensteuerAktiv: boolean
  setKirchensteuerAktiv: (kirchensteuerAktiv: boolean) => void
  kirchensteuersatz: number
  setKirchensteuersatz: (kirchensteuersatz: number) => void
  // Freistellungsauftrag accounts for tax allowance optimization
  freistellungsauftragAccounts: BankAccount[]
  setFreistellungsauftragAccounts: (freistellungsauftragAccounts: BankAccount[]) => void
  returnMode: ReturnMode
  setReturnMode: (returnMode: ReturnMode) => void
  averageReturn: number
  setAverageReturn: (averageReturn: number) => void
  standardDeviation: number
  setStandardDeviation: (standardDeviation: number) => void
  randomSeed?: number
  setRandomSeed: (randomSeed?: number) => void
  variableReturns: Record<number, number>
  setVariableReturns: (variableReturns: Record<number, number>) => void
  historicalIndex: string
  setHistoricalIndex: (historicalIndex: string) => void
  // Black Swan event configuration
  blackSwanReturns: Record<number, number> | null
  setBlackSwanReturns: (blackSwanReturns: Record<number, number> | null) => void
  blackSwanEventName: string
  setBlackSwanEventName: (blackSwanEventName: string) => void
  // Inflation scenario configuration
  inflationScenarioRates: Record<number, number> | null
  setInflationScenarioRates: (inflationScenarioRates: Record<number, number> | null) => void
  inflationScenarioReturnModifiers: Record<number, number> | null
  setInflationScenarioReturnModifiers: (inflationScenarioReturnModifiers: Record<number, number> | null) => void
  inflationScenarioName: string
  setInflationScenarioName: (inflationScenarioName: string) => void
  // Multi-asset portfolio configuration
  multiAssetConfig: import('@domain/multi-asset-portfolio').MultiAssetPortfolioConfig
  setMultiAssetConfig: (config: import('@domain/multi-asset-portfolio').MultiAssetPortfolioConfig) => void
  // Multi-asset portfolio configuration for withdrawal phase
  withdrawalMultiAssetConfig: import('@domain/multi-asset-portfolio').MultiAssetPortfolioConfig
  setWithdrawalMultiAssetConfig: (
    config: import('@domain/multi-asset-portfolio').MultiAssetPortfolioConfig,
  ) => void
  // Inflation settings for savings phase
  inflationAktivSparphase: boolean
  setInflationAktivSparphase: (inflationAktivSparphase: boolean) => void
  inflationsrateSparphase: number
  setInflationsrateSparphase: (inflationsrateSparphase: number) => void
  inflationAnwendungSparphase: 'sparplan' | 'gesamtmenge'
  setInflationAnwendungSparphase: (inflationAnwendungSparphase: 'sparplan' | 'gesamtmenge') => void
  startEnd: [number, number]
  setStartEnd: (startEnd: [number, number]) => void
  sparplan: Sparplan[]
  setSparplan: (sparplan: Sparplan[]) => void
  simulationAnnual: SimulationAnnualType
  setSimulationAnnual: (simulationAnnual: SimulationAnnualType) => void
  sparplanElemente: SparplanElement[]
  setSparplanElemente: (sparplanElemente: SparplanElement[]) => void
  // Global End of Life and Life Expectancy configuration
  endOfLife: number
  setEndOfLife: (endOfLife: number) => void
  lifeExpectancyTable: 'german_2020_22' | 'german_male_2020_22' | 'german_female_2020_22' | 'custom'
  setLifeExpectancyTable: (table: 'german_2020_22' | 'german_male_2020_22' | 'german_female_2020_22' | 'custom') => void
  customLifeExpectancy?: number
  setCustomLifeExpectancy: (expectancy?: number) => void
  // Gender and couple planning configuration
  planningMode: 'individual' | 'couple'
  setPlanningMode: (mode: 'individual' | 'couple') => void
  gender?: 'male' | 'female'
  setGender: (gender?: 'male' | 'female') => void
  spouse?: { birthYear?: number; gender: 'male' | 'female' }
  setSpouse: (spouse?: { birthYear?: number; gender: 'male' | 'female' }) => void
  // Birth year helper for end of life calculation
  birthYear?: number
  setBirthYear: (birthYear?: number) => void
  expectedLifespan?: number
  setExpectedLifespan: (lifespan?: number) => void
  useAutomaticCalculation: boolean
  setUseAutomaticCalculation: (useAutomatic: boolean) => void
  simulationData: SimulationData | null
  isLoading: boolean
  withdrawalResults: WithdrawalResult | null
  setWithdrawalResults: (withdrawalResults: WithdrawalResult | null) => void
  performSimulation: (overwrite?: { rendite?: number }) => Promise<void>
  // Configuration management
  getCurrentConfiguration: () => SavedConfiguration
  saveCurrentConfiguration: () => void
  loadSavedConfiguration: () => void
  resetToDefaults: () => void
  // Withdrawal configuration
  withdrawalConfig: WithdrawalConfiguration | null
  setWithdrawalConfig: (config: WithdrawalConfiguration | null) => void
  // Statutory pension configuration
  statutoryPensionConfig: StatutoryPensionConfig | null
  setStatutoryPensionConfig: (config: StatutoryPensionConfig | null) => void
  // Couple statutory pension configuration (new)
  coupleStatutoryPensionConfig: CoupleStatutoryPensionConfig | null
  setCoupleStatutoryPensionConfig: (config: CoupleStatutoryPensionConfig | null) => void
  // Care cost configuration
  careCostConfiguration: CareCostConfiguration
  setCareCostConfiguration: (config: CareCostConfiguration) => void
  // Financial goals configuration
  financialGoals: FinancialGoal[]
  setFinancialGoals: (goals: FinancialGoal[]) => void
  // Emergency fund configuration
  emergencyFundConfig: EmergencyFundConfig
  setEmergencyFundConfig: (config: EmergencyFundConfig) => void
  // Term life insurance configuration
  termLifeInsuranceConfig: TermLifeInsuranceConfig | null
  setTermLifeInsuranceConfig: (config: TermLifeInsuranceConfig | null) => void
  // Care insurance configuration
  careInsuranceConfig: import('@domain/care-insurance').CareInsuranceConfig | null
  setCareInsuranceConfig: (config: import('@domain/care-insurance').CareInsuranceConfig | null) => void
  // Alimony configuration
  alimonyConfig: import('@domain/alimony').AlimonyConfig
  setAlimonyConfig: (config: import('@domain/alimony').AlimonyConfig) => void
  // EM-Rente configuration
  emRenteConfig: import('@domain/em-rente').EMRenteConfig | null
  setEMRenteConfig: (config: import('@domain/em-rente').EMRenteConfig | null) => void
  // Benchmark configuration
  benchmarkConfig: import('@domain/benchmark').BenchmarkConfig
  setBenchmarkConfig: (config: import('@domain/benchmark').BenchmarkConfig) => void
}

export const SimulationProvider = ({ children }: { children: ReactNode }) => {
  // Default configuration
  const defaultConfig = useMemo(() => createDefaultConfiguration(), [])

  // Load initial configuration from storage or profiles
  const initialConfig = useInitialConfiguration(defaultConfig)
  const extendedInitialConfig = initialConfig as ExtendedSavedConfiguration

  // One store for each provider. The store holds the whole state. The slice hooks in `~/state` read it directly.
  const [store] = useState(() =>
    createSimulationStore(createInitialState({ initialConfig, extendedInitialConfig, defaultConfig })),
  )
  const state = useSimulationState(store)

  // Use orchestration hook to manage configuration, simulation, and effects
  const { configManagement, performSimulation, setEndOfLifeRounded } = useSimulationOrchestration(defaultConfig, state)

  // Build context value using custom hook
  const value = useSimulationContextValue(state, configManagement, performSimulation, setEndOfLifeRounded)

  // `useSimulation()` is the compatibility wrapper: it reads the context value and renders on each change.
  // The slice hooks read the store context. The store does not change, so a slice consumer renders only for its slice.
  return (
    <SimulationStoreContext.Provider value={store}>
      <SimulationContext.Provider value={value}>{children}</SimulationContext.Provider>
    </SimulationStoreContext.Provider>
  )
}
