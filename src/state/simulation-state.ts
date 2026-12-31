import type { BasiszinsConfiguration } from '@domain/types/basiszins'
import type { WithdrawalConfiguration } from '@domain/types/withdrawal'
import type { WithdrawalResult } from '@domain/withdrawal'
import type { StatutoryPensionConfig, CoupleStatutoryPensionConfig } from '@domain/statutory-pension'
import type { CareCostConfiguration } from '@domain/care-cost-simulation'
import type { FinancialGoal } from '@domain/financial-goals'
import type { EmergencyFundConfig } from '@domain/emergency-fund'
import type { TermLifeInsuranceConfig } from '@domain/term-life-insurance'
import type { CareInsuranceConfig } from '@domain/care-insurance'
import type { AlimonyConfig } from '@domain/alimony'
import type { EMRenteConfig } from '@domain/em-rente'
import type { BenchmarkConfig } from '@domain/benchmark'
import type { MultiAssetPortfolioConfig } from '@domain/multi-asset-portfolio'
import type { AssetClass } from '@domain/asset-class'
import type { BankAccount } from '@domain/freistellungsauftrag-optimization'
import type { ReturnMode } from '@domain/types/returns'
import type { Sparplan, SparplanElement } from '@domain/types/sparplan'
import type { SimulationAnnualType } from '@domain/types/simulation'
import type { SimulationData } from '~/contexts/helpers/config-types'

export type LifeExpectancyTable = 'german_2020_22' | 'german_male_2020_22' | 'german_female_2020_22' | 'custom'
export type Gender = 'male' | 'female'
export type PlanningMode = 'individual' | 'couple'
export interface SpouseConfig {
  birthYear?: number
  gender: Gender
}

/**
 * The complete state of the simulation store.
 * The configuration fields come first. The result fields (`simulationData`, `isLoading`, `withdrawalResults`)
 * are runtime values. The store holds them too, so one subscription model covers all values.
 */
export interface SimulationStoreState {
  // Tax
  rendite: number
  steuerlast: number
  teilfreistellungsquote: number
  freibetragPerYear: { [year: number]: number }
  basiszinsConfiguration: BasiszinsConfiguration
  steuerReduzierenEndkapitalSparphase: boolean
  steuerReduzierenEndkapitalEntspharphase: boolean
  grundfreibetragAktiv: boolean
  grundfreibetragBetrag: number
  grundfreibetragManuell: boolean
  personalTaxRate: number
  guenstigerPruefungAktiv: boolean
  kirchensteuerAktiv: boolean
  kirchensteuersatz: number
  assetClass: AssetClass
  customTeilfreistellungsquote: number
  freistellungsauftragAccounts: BankAccount[]
  // Returns
  returnMode: ReturnMode
  averageReturn: number
  standardDeviation: number
  randomSeed?: number
  variableReturns: Record<number, number>
  historicalIndex: string
  multiAssetConfig: MultiAssetPortfolioConfig
  withdrawalMultiAssetConfig: MultiAssetPortfolioConfig
  // Scenarios
  blackSwanReturns: Record<number, number> | null
  blackSwanEventName: string
  inflationScenarioRates: Record<number, number> | null
  inflationScenarioReturnModifiers: Record<number, number> | null
  inflationScenarioName: string
  // Inflation of the savings phase
  inflationAktivSparphase: boolean
  inflationsrateSparphase: number
  inflationAnwendungSparphase: 'sparplan' | 'gesamtmenge'
  // Savings plan
  startEnd: [number, number]
  sparplan: Sparplan[]
  simulationAnnual: SimulationAnnualType
  sparplanElemente: SparplanElement[]
  // Life expectancy and planning mode
  endOfLife: number
  lifeExpectancyTable: LifeExpectancyTable
  customLifeExpectancy?: number
  planningMode: PlanningMode
  gender?: Gender
  spouse?: SpouseConfig
  birthYear?: number
  expectedLifespan?: number
  useAutomaticCalculation: boolean
  // Withdrawal, pension and insurance
  withdrawalConfig: WithdrawalConfiguration | null
  statutoryPensionConfig: StatutoryPensionConfig | null
  coupleStatutoryPensionConfig: CoupleStatutoryPensionConfig | null
  careCostConfiguration: CareCostConfiguration
  financialGoals: FinancialGoal[]
  emergencyFundConfig: EmergencyFundConfig
  termLifeInsuranceConfig: TermLifeInsuranceConfig | null
  careInsuranceConfig: CareInsuranceConfig | null
  alimonyConfig: AlimonyConfig
  emRenteConfig: EMRenteConfig | null
  benchmarkConfig: BenchmarkConfig
  // Results
  simulationData: SimulationData | null
  isLoading: boolean
  withdrawalResults: WithdrawalResult | null
}

export type StateKey = keyof SimulationStoreState

/** Key lists of the slices. Each slice hook subscribes to its keys only. */
const sliceKeys = <K extends StateKey>(...keys: K[]): readonly K[] => keys

export const TAX_CONFIG_KEYS = sliceKeys(
  'steuerlast',
  'teilfreistellungsquote',
  'freibetragPerYear',
  'basiszinsConfiguration',
  'steuerReduzierenEndkapitalSparphase',
  'steuerReduzierenEndkapitalEntspharphase',
  'grundfreibetragAktiv',
  'grundfreibetragBetrag',
  'grundfreibetragManuell',
  'personalTaxRate',
  'guenstigerPruefungAktiv',
  'kirchensteuerAktiv',
  'kirchensteuersatz',
  'assetClass',
  'customTeilfreistellungsquote',
  'freistellungsauftragAccounts',
)

export const RETURN_CONFIG_KEYS = sliceKeys(
  'rendite',
  'returnMode',
  'averageReturn',
  'standardDeviation',
  'randomSeed',
  'variableReturns',
  'historicalIndex',
  'multiAssetConfig',
  'withdrawalMultiAssetConfig',
)

export const SCENARIO_KEYS = sliceKeys(
  'blackSwanReturns',
  'blackSwanEventName',
  'inflationScenarioRates',
  'inflationScenarioReturnModifiers',
  'inflationScenarioName',
)

export const INFLATION_CONFIG_KEYS = sliceKeys(
  'inflationAktivSparphase',
  'inflationsrateSparphase',
  'inflationAnwendungSparphase',
)

export const SAVINGS_PLAN_KEYS = sliceKeys('startEnd', 'sparplan', 'simulationAnnual', 'sparplanElemente')

export const LIFE_PLANNING_KEYS = sliceKeys(
  'endOfLife',
  'lifeExpectancyTable',
  'customLifeExpectancy',
  'planningMode',
  'gender',
  'spouse',
  'birthYear',
  'expectedLifespan',
  'useAutomaticCalculation',
)

export const WITHDRAWAL_CONFIG_KEYS = sliceKeys(
  'withdrawalConfig',
  'statutoryPensionConfig',
  'coupleStatutoryPensionConfig',
  'careCostConfiguration',
  'alimonyConfig',
  'emRenteConfig',
)

export const GOALS_AND_INSURANCE_KEYS = sliceKeys(
  'financialGoals',
  'emergencyFundConfig',
  'termLifeInsuranceConfig',
  'careInsuranceConfig',
  'benchmarkConfig',
)

export const SIMULATION_RESULT_KEYS = sliceKeys('simulationData', 'isLoading', 'withdrawalResults')

/**
 * Complete list of the state keys. The type forces an entry for each key of `SimulationStoreState`.
 * The setter factory uses it, because `randomSeed` and similar keys can hold `undefined`.
 */
const STATE_KEY_MAP: Record<StateKey, true> = {
  rendite: true, steuerlast: true, teilfreistellungsquote: true, freibetragPerYear: true,
  basiszinsConfiguration: true, steuerReduzierenEndkapitalSparphase: true,
  steuerReduzierenEndkapitalEntspharphase: true, grundfreibetragAktiv: true, grundfreibetragBetrag: true, grundfreibetragManuell: true,
  personalTaxRate: true, guenstigerPruefungAktiv: true, kirchensteuerAktiv: true, kirchensteuersatz: true,
  assetClass: true, customTeilfreistellungsquote: true, freistellungsauftragAccounts: true,
  returnMode: true, averageReturn: true, standardDeviation: true, randomSeed: true, variableReturns: true,
  historicalIndex: true, multiAssetConfig: true, withdrawalMultiAssetConfig: true,
  blackSwanReturns: true, blackSwanEventName: true, inflationScenarioRates: true,
  inflationScenarioReturnModifiers: true, inflationScenarioName: true,
  inflationAktivSparphase: true, inflationsrateSparphase: true, inflationAnwendungSparphase: true,
  startEnd: true, sparplan: true, simulationAnnual: true, sparplanElemente: true,
  endOfLife: true, lifeExpectancyTable: true, customLifeExpectancy: true, planningMode: true, gender: true,
  spouse: true, birthYear: true, expectedLifespan: true, useAutomaticCalculation: true,
  withdrawalConfig: true, statutoryPensionConfig: true, coupleStatutoryPensionConfig: true,
  careCostConfiguration: true, financialGoals: true, emergencyFundConfig: true,
  termLifeInsuranceConfig: true, careInsuranceConfig: true, alimonyConfig: true, emRenteConfig: true,
  benchmarkConfig: true, simulationData: true, isLoading: true, withdrawalResults: true,
}

export const ALL_STATE_KEYS = Object.keys(STATE_KEY_MAP) as StateKey[]
