import type { BasiszinsConfiguration } from './basiszins'
import type { ReturnMode } from './returns'
import type { Sparplan } from './sparplan'
import type { SimulationAnnualType } from './simulation'
import type { WithdrawalConfiguration } from './withdrawal'
import type { StatutoryPensionConfig, CoupleStatutoryPensionConfig } from '@domain/statutory-pension'
import type { CareCostConfiguration } from '@domain/care-cost-simulation'
import type { FinancialGoal } from '@domain/financial-goals'
import type { EmergencyFundConfig } from '@domain/emergency-fund'
import type { MultiAssetPortfolioConfig } from '@domain/multi-asset-portfolio'
import type { AssetClass } from '@domain/asset-class'
import type { TermLifeInsuranceConfig } from '@domain/term-life-insurance'
import type { CareInsuranceConfig } from '@domain/care-insurance'
import type { AlimonyConfig } from '@domain/alimony'
import type { EMRenteConfig } from '@domain/em-rente'
import type { BankAccount } from '@domain/freistellungsauftrag-optimization'

/**
 * Extended SavedConfiguration with optional fields properly typed
 */
export interface ExtendedSavedConfiguration {
  rendite: number
  steuerlast: number
  teilfreistellungsquote: number
  freibetragPerYear: { [year: number]: number }
  basiszinsConfiguration?: BasiszinsConfiguration
  steuerReduzierenEndkapitalSparphase?: boolean
  steuerReduzierenEndkapitalEntspharphase?: boolean
  grundfreibetragAktiv?: boolean
  grundfreibetragBetrag?: number
  personalTaxRate?: number
  guenstigerPruefungAktiv?: boolean
  kirchensteuerAktiv?: boolean
  kirchensteuersatz?: number
  assetClass?: AssetClass
  customTeilfreistellungsquote?: number
  freistellungsauftragAccounts?: BankAccount[]
  returnMode: ReturnMode
  averageReturn: number
  standardDeviation: number
  randomSeed?: number
  variableReturns: Record<number, number>
  historicalIndex?: string
  multiAssetConfig?: MultiAssetPortfolioConfig
  withdrawalMultiAssetConfig?: MultiAssetPortfolioConfig
  inflationAktivSparphase?: boolean
  inflationsrateSparphase?: number
  inflationAnwendungSparphase?: 'sparplan' | 'gesamtmenge'
  startEnd: [number, number]
  sparplan: Sparplan[]
  simulationAnnual: SimulationAnnualType
  endOfLife?: number
  lifeExpectancyTable?: 'german_2020_22' | 'german_male_2020_22' | 'german_female_2020_22' | 'custom'
  customLifeExpectancy?: number
  planningMode?: 'individual' | 'couple'
  gender?: 'male' | 'female'
  spouse?: { birthYear?: number; gender: 'male' | 'female' }
  birthYear?: number
  expectedLifespan?: number
  useAutomaticCalculation?: boolean
  withdrawal?: WithdrawalConfiguration
  statutoryPensionConfig?: StatutoryPensionConfig
  coupleStatutoryPensionConfig?: CoupleStatutoryPensionConfig
  careCostConfiguration?: CareCostConfiguration
  financialGoals?: FinancialGoal[]
  emergencyFundConfig?: EmergencyFundConfig
  termLifeInsuranceConfig?: TermLifeInsuranceConfig
  careInsuranceConfig?: CareInsuranceConfig
  alimonyConfig?: AlimonyConfig
  emRenteConfig?: EMRenteConfig
}
