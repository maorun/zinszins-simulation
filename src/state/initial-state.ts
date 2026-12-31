import { convertSparplanToElements } from '@domain/sparplan-utils'
import { convertLegacyToCoupleConfig, type CoupleStatutoryPensionConfig } from '@domain/statutory-pension'
import { createDefaultCareCostConfiguration } from '@domain/care-cost-simulation'
import { defaultEmergencyFundConfig } from '@domain/emergency-fund'
import { getDefaultAlimonyConfig } from '@domain/alimony'
import { getDefaultBenchmarkConfig } from '@domain/benchmark'
import { getGrundfreibetragForYear, LATEST_TAX_YEAR } from '@domain/tax-years'
import { resolveGrundfreibetragManuell } from '@domain/steuer'
import type { AssetClass } from '@domain/asset-class'
import type { SavedConfiguration } from '~/infrastructure/storage/config-storage'
import type { ExtendedSavedConfiguration } from '~/contexts/helpers/config-types'
import type { DefaultConfigType } from '~/contexts/helpers/default-config'
import { createFallbackMultiAssetConfig } from '~/contexts/helpers/multi-asset-defaults'
import type { SimulationStoreState } from './simulation-state'

export interface InitialStateInput {
  initialConfig: SavedConfiguration
  extendedInitialConfig: ExtendedSavedConfiguration
  defaultConfig: DefaultConfigType
}

type MultiAssetConfig = SimulationStoreState['multiAssetConfig']

/** Withdrawal phase default: fewer stocks, more bonds. */
function createConservativeConfig(defaultConfig: MultiAssetConfig): MultiAssetConfig {
  const { assetClasses } = defaultConfig
  return {
    ...defaultConfig,
    assetClasses: {
      ...assetClasses,
      stocks_domestic: { ...assetClasses.stocks_domestic, targetAllocation: 0.3, expectedReturn: 0.06, volatility: 0.18 },
      stocks_international: {
        ...assetClasses.stocks_international,
        targetAllocation: 0.15,
        expectedReturn: 0.055,
        volatility: 0.16,
      },
      bonds_government: { ...assetClasses.bonds_government, targetAllocation: 0.35, expectedReturn: 0.025, volatility: 0.04 },
      bonds_corporate: { ...assetClasses.bonds_corporate, targetAllocation: 0.15, expectedReturn: 0.035, volatility: 0.06 },
    },
  }
}

function initializeCoupleStatutoryPension(
  { initialConfig, extendedInitialConfig, defaultConfig }: InitialStateInput,
): CoupleStatutoryPensionConfig | null {
  const legacyConfig = initialConfig.statutoryPensionConfig
  const currentPlanningMode = extendedInitialConfig.planningMode || defaultConfig.planningMode
  if (legacyConfig && !initialConfig.coupleStatutoryPensionConfig) {
    return convertLegacyToCoupleConfig(legacyConfig, currentPlanningMode)
  }
  return initialConfig.coupleStatutoryPensionConfig || null
}

function createTaxRateState({ initialConfig, extendedInitialConfig: ext, defaultConfig }: InitialStateInput) {
  return {
    steuerlast: initialConfig.steuerlast,
    teilfreistellungsquote: initialConfig.teilfreistellungsquote,
    freibetragPerYear: initialConfig.freibetragPerYear,
    basiszinsConfiguration: ext.basiszinsConfiguration || defaultConfig.basiszinsConfiguration,
    steuerReduzierenEndkapitalSparphase: ext.steuerReduzierenEndkapitalSparphase ?? true,
    steuerReduzierenEndkapitalEntspharphase: ext.steuerReduzierenEndkapitalEntspharphase ?? true,
    assetClass: ext.assetClass ?? ('equity-fund' as AssetClass),
    customTeilfreistellungsquote: ext.customTeilfreistellungsquote ?? 0.3,
  }
}

function createGrundfreibetragState(ext: ExtendedSavedConfiguration) {
  return {
    grundfreibetragAktiv: ext.grundfreibetragAktiv ?? true,
    grundfreibetragBetrag: ext.grundfreibetragBetrag ?? getGrundfreibetragForYear(LATEST_TAX_YEAR),
    grundfreibetragManuell: resolveGrundfreibetragManuell(ext.grundfreibetragManuell, ext.grundfreibetragBetrag),
  }
}

function createPersonalTaxState({ extendedInitialConfig: ext, defaultConfig }: InitialStateInput) {
  return {
    ...createGrundfreibetragState(ext),
    personalTaxRate: ext.personalTaxRate ?? defaultConfig.personalTaxRate,
    guenstigerPruefungAktiv: ext.guenstigerPruefungAktiv ?? defaultConfig.guenstigerPruefungAktiv,
    kirchensteuerAktiv: ext.kirchensteuerAktiv ?? false,
    kirchensteuersatz: ext.kirchensteuersatz ?? 9,
    freistellungsauftragAccounts: ext.freistellungsauftragAccounts ?? [],
  }
}

function createReturnState({ initialConfig, extendedInitialConfig: ext, defaultConfig }: InitialStateInput) {
  return {
    rendite: initialConfig.rendite,
    returnMode: initialConfig.returnMode,
    averageReturn: initialConfig.averageReturn,
    standardDeviation: initialConfig.standardDeviation,
    randomSeed: initialConfig.randomSeed,
    variableReturns: initialConfig.variableReturns,
    historicalIndex: ext.historicalIndex || defaultConfig.historicalIndex,
    multiAssetConfig: ext.multiAssetConfig || createFallbackMultiAssetConfig(),
    withdrawalMultiAssetConfig:
      ext.withdrawalMultiAssetConfig || createConservativeConfig(createFallbackMultiAssetConfig()),
  }
}

function createPlanningState(input: InitialStateInput) {
  const { initialConfig, extendedInitialConfig: ext, defaultConfig } = input
  return {
    startEnd: initialConfig.startEnd,
    sparplan: initialConfig.sparplan,
    simulationAnnual: initialConfig.simulationAnnual,
    sparplanElemente: convertSparplanToElements(
      initialConfig.sparplan,
      initialConfig.startEnd,
      initialConfig.simulationAnnual,
    ),
    endOfLife: ext.endOfLife ?? initialConfig.startEnd[1],
    lifeExpectancyTable: ext.lifeExpectancyTable ?? defaultConfig.lifeExpectancyTable,
    customLifeExpectancy: ext.customLifeExpectancy,
    planningMode: ext.planningMode ?? defaultConfig.planningMode,
    gender: ext.gender,
    spouse: ext.spouse,
    birthYear: ext.birthYear,
    expectedLifespan: ext.expectedLifespan ?? defaultConfig.expectedLifespan,
    useAutomaticCalculation: ext.useAutomaticCalculation ?? true,
  }
}

function createWithdrawalState(input: InitialStateInput) {
  const { initialConfig, extendedInitialConfig: ext } = input
  return {
    withdrawalConfig: initialConfig.withdrawal || null,
    statutoryPensionConfig: initialConfig.statutoryPensionConfig || null,
    coupleStatutoryPensionConfig: initializeCoupleStatutoryPension(input),
    careCostConfiguration: ext.careCostConfiguration || createDefaultCareCostConfiguration(),
    alimonyConfig: ext.alimonyConfig || getDefaultAlimonyConfig(),
    emRenteConfig: ext.emRenteConfig || null,
  }
}

function createGoalsAndInsuranceState({ extendedInitialConfig: ext }: InitialStateInput) {
  return {
    financialGoals: ext.financialGoals || [],
    emergencyFundConfig: ext.emergencyFundConfig || defaultEmergencyFundConfig,
    termLifeInsuranceConfig: ext.termLifeInsuranceConfig || null,
    careInsuranceConfig: ext.careInsuranceConfig || null,
    benchmarkConfig: getDefaultBenchmarkConfig(),
  }
}

/**
 * Build the first state of the store from the loaded configuration.
 * The defaults are the same as the defaults of the former `useState` hooks.
 */
export function createInitialState(input: InitialStateInput): SimulationStoreState {
  const { extendedInitialConfig: ext, defaultConfig } = input
  return {
    ...createTaxRateState(input),
    ...createPersonalTaxState(input),
    ...createReturnState(input),
    ...createPlanningState(input),
    ...createWithdrawalState(input),
    ...createGoalsAndInsuranceState(input),
    blackSwanReturns: null,
    blackSwanEventName: '',
    inflationScenarioRates: null,
    inflationScenarioReturnModifiers: null,
    inflationScenarioName: '',
    inflationAktivSparphase: ext.inflationAktivSparphase ?? defaultConfig.inflationAktivSparphase,
    inflationsrateSparphase: ext.inflationsrateSparphase ?? defaultConfig.inflationsrateSparphase,
    inflationAnwendungSparphase: ext.inflationAnwendungSparphase ?? defaultConfig.inflationAnwendungSparphase,
    simulationData: null,
    isLoading: false,
    withdrawalResults: null,
  }
}
