import { useMemo } from 'react'
import { getTotalCapitalAtYear, calculateWithdrawalDuration, type WithdrawalResult } from '@domain/withdrawal'
import type { WithdrawalConfiguration } from '~/infrastructure/storage/config-storage'
import { useTaxConfig, useLifePlanning, useReturnConfig } from '~/state'
import type { StatutoryPensionConfig } from '@domain/statutory-pension'
import type { MultiAssetPortfolioConfig } from '@domain/multi-asset-portfolio'
import { createPlanConfig, runPlan } from '@domain/engine/run-plan'
import type { SparplanElement } from '@domain/types/sparplan'

/**
 * Calculate starting capital and return null if invalid
 */
function getStartingCapital(elemente: SparplanElement[], startOfIndependence: number): number | null {
  if (!elemente || elemente.length === 0) {
    return null
  }

  const startingCapital = getTotalCapitalAtYear(elemente, startOfIndependence)
  if (startingCapital <= 0) {
    return null
  }

  return startingCapital
}

/**
 * Convert withdrawal result to sorted array for display
 */
function convertWithdrawalResultToArray(withdrawalResult: WithdrawalResult) {
  return Object.entries(withdrawalResult)
    .map(([year, data]) => ({
      year: parseInt(year),
      ...data,
    }))
    .sort((a, b) => b.year - a.year)
}

/**
 * Parameters for building withdrawal result
 */
type BuildWithdrawalResultParams = {
  elemente: SparplanElement[]
  currentConfig: WithdrawalConfiguration
  effectiveStatutoryPensionConfig: StatutoryPensionConfig | null | undefined
  startOfIndependence: number
  endOfLife: number
  withdrawalMultiAssetConfig: MultiAssetPortfolioConfig | undefined
  steuerlast: number
  teilfreistellungsquote: number
  grundfreibetragAktiv: boolean
  grundfreibetragBetrag: number
  grundfreibetragManuell: boolean
  guenstigerPruefungAktiv: boolean
  personalTaxRate: number
  steuerReduzierenEndkapitalEntspharphase: boolean
  birthYear: number | undefined
  lifeExpectancyTable: 'german_2020_22' | 'german_male_2020_22' | 'german_female_2020_22' | 'custom'
  planningMode: 'individual' | 'couple'
  gender: 'male' | 'female' | undefined
  customLifeExpectancy: number | undefined
}

/**
 * Compute withdrawal data from result
 */
function computeWithdrawalData(
  withdrawalResult: WithdrawalResult,
  startingCapital: number,
  startOfIndependence: number,
) {
  const withdrawalArray = convertWithdrawalResultToArray(withdrawalResult)
  const duration = calculateWithdrawalDuration(withdrawalResult, startOfIndependence + 1)

  return {
    startingCapital,
    withdrawalArray,
    withdrawalResult,
    duration,
  }
}

/**
 * Build withdrawal result with the engine. The savings elements are already simulated.
 * The hook gets the tax rates as fractions, the configuration holds them in percent.
 */
function buildWithdrawalResult(params: BuildWithdrawalResultParams): WithdrawalResult {
  const config = createPlanConfig({
    startEnd: [params.startOfIndependence, params.endOfLife],
    endOfLife: params.endOfLife,
    steuerlast: params.steuerlast * 100,
    teilfreistellungsquote: params.teilfreistellungsquote * 100,
    withdrawal: params.currentConfig,
    withdrawalMultiAssetConfig: params.withdrawalMultiAssetConfig,
    statutoryPensionConfig: params.effectiveStatutoryPensionConfig || undefined,
    grundfreibetragAktiv: params.grundfreibetragAktiv,
    grundfreibetragBetrag: params.grundfreibetragBetrag,
    grundfreibetragManuell: params.grundfreibetragManuell,
    guenstigerPruefungAktiv: params.guenstigerPruefungAktiv,
    personalTaxRate: params.personalTaxRate,
    steuerReduzierenEndkapitalEntspharphase: params.steuerReduzierenEndkapitalEntspharphase,
    birthYear: params.birthYear,
    lifeExpectancyTable: params.lifeExpectancyTable,
    planningMode: params.planningMode,
    gender: params.gender,
    customLifeExpectancy: params.customLifeExpectancy,
  })

  return runPlan(config, { simulatedElements: params.elemente }).withdrawal ?? {}
}

/**
 * Extract and destructure simulation context values
 */
function useSimulationValuesForWithdrawal() {
  const {
    steuerReduzierenEndkapitalEntspharphase,
    grundfreibetragAktiv,
    grundfreibetragBetrag,
    grundfreibetragManuell,
    guenstigerPruefungAktiv,
    personalTaxRate,
  } = useTaxConfig()
  const {
    endOfLife,
    lifeExpectancyTable,
    customLifeExpectancy,
    planningMode,
    gender,
    birthYear,
  } = useLifePlanning()
  const { withdrawalMultiAssetConfig } = useReturnConfig()

  return useMemo(() => ({
    steuerReduzierenEndkapitalEntspharphase,
    grundfreibetragAktiv,
    grundfreibetragBetrag,
    grundfreibetragManuell,
    endOfLife,
    lifeExpectancyTable,
    customLifeExpectancy,
    planningMode,
    gender,
    birthYear,
    guenstigerPruefungAktiv,
    personalTaxRate,
    withdrawalMultiAssetConfig,
  }), [
    steuerReduzierenEndkapitalEntspharphase,
    grundfreibetragAktiv,
    grundfreibetragBetrag,
    grundfreibetragManuell,
    endOfLife,
    lifeExpectancyTable,
    customLifeExpectancy,
    planningMode,
    gender,
    birthYear,
    guenstigerPruefungAktiv,
    personalTaxRate,
    withdrawalMultiAssetConfig,
  ])
}

/**
 * Hook to prepare withdrawal calculation parameters from simulation context
 */
function useWithdrawalCalculationParams(
  elemente: SparplanElement[],
  startOfIndependence: number,
  currentConfig: WithdrawalConfiguration,
  steuerlast: number,
  teilfreistellungsquote: number,
  effectiveStatutoryPensionConfig: StatutoryPensionConfig | null | undefined,
): BuildWithdrawalResultParams {
  const simValues = useSimulationValuesForWithdrawal()

  return useMemo(
    () => ({
      elemente,
      currentConfig,
      effectiveStatutoryPensionConfig,
      startOfIndependence,
      endOfLife: simValues.endOfLife,
      withdrawalMultiAssetConfig: simValues.withdrawalMultiAssetConfig,
      steuerlast,
      teilfreistellungsquote,
      grundfreibetragAktiv: simValues.grundfreibetragAktiv,
      grundfreibetragBetrag: simValues.grundfreibetragBetrag,
      grundfreibetragManuell: simValues.grundfreibetragManuell,
      guenstigerPruefungAktiv: simValues.guenstigerPruefungAktiv,
      personalTaxRate: simValues.personalTaxRate,
      steuerReduzierenEndkapitalEntspharphase: simValues.steuerReduzierenEndkapitalEntspharphase,
      birthYear: simValues.birthYear || 1990,
      lifeExpectancyTable: simValues.lifeExpectancyTable,
      planningMode: simValues.planningMode,
      gender: simValues.gender,
      customLifeExpectancy: simValues.customLifeExpectancy,
    }),
    [
      elemente,
      currentConfig,
      effectiveStatutoryPensionConfig,
      startOfIndependence,
      steuerlast,
      teilfreistellungsquote,
      simValues,
    ],
  )
}

export function useWithdrawalData(
  elemente: SparplanElement[],
  startOfIndependence: number,
  currentConfig: WithdrawalConfiguration,
  steuerlast: number,
  teilfreistellungsquote: number,
  effectiveStatutoryPensionConfig: StatutoryPensionConfig | null | undefined,
) {
  const params = useWithdrawalCalculationParams(
    elemente,
    startOfIndependence,
    currentConfig,
    steuerlast,
    teilfreistellungsquote,
    effectiveStatutoryPensionConfig,
  )

  const withdrawalData = useMemo(() => {
    const startingCapital = getStartingCapital(params.elemente, params.startOfIndependence)
    if (startingCapital === null) {
      return null
    }

    const withdrawalResult = buildWithdrawalResult(params)

    return computeWithdrawalData(withdrawalResult, startingCapital, params.startOfIndependence)
  }, [params])

  return withdrawalData
}
