import { useMemo } from 'react'
import {
  useLifePlanning,
  useWithdrawalConfig,
  useGoalsAndInsurance,
  useSimulationUpdate,
  type SimulationStoreState,
} from '~/state'

function useGlobalPlanningSetters() {
  const update = useSimulationUpdate()

  return useMemo(
    () => ({
      setEndOfLife: (value: number) => update({ endOfLife: Math.round(value) }),
      setLifeExpectancyTable: (value: SimulationStoreState['lifeExpectancyTable']) =>
        update({ lifeExpectancyTable: value }),
      setCustomLifeExpectancy: (value?: number) => update({ customLifeExpectancy: value }),
      setExpectedLifespan: (value?: number) => update({ expectedLifespan: value }),
      setUseAutomaticCalculation: (value: boolean) => update({ useAutomaticCalculation: value }),
      setBirthYear: (value?: number) => update({ birthYear: value }),
      setPlanningMode: (value: SimulationStoreState['planningMode']) => update({ planningMode: value }),
      setGender: (value?: SimulationStoreState['gender']) => update({ gender: value }),
      setSpouse: (value?: SimulationStoreState['spouse']) => update({ spouse: value }),
      setCoupleStatutoryPensionConfig: (value: SimulationStoreState['coupleStatutoryPensionConfig']) =>
        update({ coupleStatutoryPensionConfig: value }),
      setCareCostConfiguration: (value: SimulationStoreState['careCostConfiguration']) =>
        update({ careCostConfiguration: value }),
      setTermLifeInsuranceConfig: (value: SimulationStoreState['termLifeInsuranceConfig']) =>
        update({ termLifeInsuranceConfig: value }),
      setCareInsuranceConfig: (value: SimulationStoreState['careInsuranceConfig']) =>
        update({ careInsuranceConfig: value }),
      setEMRenteConfig: (value: SimulationStoreState['emRenteConfig']) => update({ emRenteConfig: value }),
    }),
    [update],
  )
}

/**
 * Custom hook that extracts and organizes all the simulation context data
 * needed by the GlobalPlanningConfiguration component.
 */
export function useGlobalPlanningData() {
  const life = useLifePlanning()
  const { coupleStatutoryPensionConfig, careCostConfiguration, emRenteConfig } = useWithdrawalConfig()
  const { termLifeInsuranceConfig, careInsuranceConfig } = useGoalsAndInsurance()
  const setters = useGlobalPlanningSetters()

  return {
    globalEndOfLife: life.endOfLife,
    lifeExpectancyTable: life.lifeExpectancyTable,
    customLifeExpectancy: life.customLifeExpectancy,
    expectedLifespan: life.expectedLifespan,
    useAutomaticCalculation: life.useAutomaticCalculation,
    birthYear: life.birthYear,
    planningMode: life.planningMode,
    gender: life.gender,
    spouse: life.spouse,
    coupleStatutoryPensionConfig,
    careCostConfiguration,
    termLifeInsuranceConfig,
    careInsuranceConfig,
    emRenteConfig,
    ...setters,
  }
}
