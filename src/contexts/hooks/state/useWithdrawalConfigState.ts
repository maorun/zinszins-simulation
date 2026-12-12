import { useState } from 'react'
import type { SavedConfiguration, WithdrawalConfiguration } from '~/infrastructure/storage/config-storage'
import {
  convertLegacyToCoupleConfig,
  type StatutoryPensionConfig,
  type CoupleStatutoryPensionConfig,
} from '@domain/statutory-pension'
import {
  createDefaultCareCostConfiguration,
  type CareCostConfiguration,
} from '@domain/care-cost-simulation'
import type { FinancialGoal } from '@domain/financial-goals'
import { defaultEmergencyFundConfig, type EmergencyFundConfig } from '@domain/emergency-fund'
import type { TermLifeInsuranceConfig } from '@domain/term-life-insurance'
import type { CareInsuranceConfig } from '@domain/care-insurance'
import type { ExtendedSavedConfiguration } from '../../helpers/config-types'
import { getDefaultAlimonyConfig, type AlimonyConfig } from '@domain/alimony'
import type { EMRenteConfig } from '@domain/em-rente'

export interface WithdrawalConfigStateConfig {
  initialConfig: SavedConfiguration
  extendedInitialConfig: ExtendedSavedConfiguration
  defaultPlanningMode: 'individual' | 'couple'
}

function initializeCoupleStatutoryPension(
  initialConfig: SavedConfiguration,
  extendedInitialConfig: ExtendedSavedConfiguration,
  defaultPlanningMode: 'individual' | 'couple',
): CoupleStatutoryPensionConfig | null {
  const legacyConfig = initialConfig.statutoryPensionConfig
  const currentPlanningMode = extendedInitialConfig.planningMode || defaultPlanningMode
  if (legacyConfig && !initialConfig.coupleStatutoryPensionConfig) {
    return convertLegacyToCoupleConfig(legacyConfig, currentPlanningMode)
  }
  return initialConfig.coupleStatutoryPensionConfig || null
}

export function useWithdrawalConfigState(config: WithdrawalConfigStateConfig) {
  const { initialConfig, extendedInitialConfig, defaultPlanningMode } = config

  const [withdrawalConfig, setWithdrawalConfig] = useState<WithdrawalConfiguration | null>(
    initialConfig.withdrawal || null,
  )

  const [statutoryPensionConfig, setStatutoryPensionConfig] = useState<StatutoryPensionConfig | null>(
    initialConfig.statutoryPensionConfig || null,
  )

  const [coupleStatutoryPensionConfig, setCoupleStatutoryPensionConfig] = useState<CoupleStatutoryPensionConfig | null>(
    () => initializeCoupleStatutoryPension(initialConfig, extendedInitialConfig, defaultPlanningMode),
  )

  const [careCostConfiguration, setCareCostConfiguration] = useState<CareCostConfiguration>(
    () => extendedInitialConfig.careCostConfiguration || createDefaultCareCostConfiguration(),
  )

  const [financialGoals, setFinancialGoals] = useState<FinancialGoal[]>(extendedInitialConfig.financialGoals || [])

  const [emergencyFundConfig, setEmergencyFundConfig] = useState<EmergencyFundConfig>(
    () => extendedInitialConfig.emergencyFundConfig || defaultEmergencyFundConfig,
  )

  const [termLifeInsuranceConfig, setTermLifeInsuranceConfig] = useState<TermLifeInsuranceConfig | null>(
    extendedInitialConfig.termLifeInsuranceConfig || null,
  )

  const [careInsuranceConfig, setCareInsuranceConfig] = useState<CareInsuranceConfig | null>(
    extendedInitialConfig.careInsuranceConfig || null,
  )

  const [alimonyConfig, setAlimonyConfig] = useState<AlimonyConfig>(
    () => extendedInitialConfig.alimonyConfig || getDefaultAlimonyConfig(),
  )

  const [emRenteConfig, setEMRenteConfig] = useState<EMRenteConfig | null>(
    extendedInitialConfig.emRenteConfig || null,
  )

  return {
    withdrawalConfig, setWithdrawalConfig,
    statutoryPensionConfig, setStatutoryPensionConfig,
    coupleStatutoryPensionConfig, setCoupleStatutoryPensionConfig,
    careCostConfiguration, setCareCostConfiguration,
    financialGoals, setFinancialGoals,
    emergencyFundConfig, setEmergencyFundConfig,
    termLifeInsuranceConfig, setTermLifeInsuranceConfig,
    careInsuranceConfig, setCareInsuranceConfig,
    alimonyConfig, setAlimonyConfig,
    emRenteConfig, setEMRenteConfig,
  }
}
