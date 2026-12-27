import { useMemo } from 'react'
import {
  useInflationConfig,
  useReturnConfig,
  useSavingsPlan,
  useSimulationSelector,
  useTaxConfig,
  type SimulationStoreState,
} from '~/state'
import { useReturnConfiguration } from './useReturnConfiguration'
import type { SensitivityAnalysisConfig } from '@domain/sensitivity-analysis'

const selectSimulationData = (state: SimulationStoreState) => state.simulationData

/**
 * Custom hook that provides analysis configuration for HomePageAnalysisSection
 * Extracts simulation state and builds return config and sensitivity analysis config
 */
export function useAnalysisConfig() {
  const returnConfigSlice = useReturnConfig()
  const { startEnd, sparplanElemente, simulationAnnual } = useSavingsPlan()
  const { steuerlast, teilfreistellungsquote, freibetragPerYear, steuerReduzierenEndkapitalSparphase } = useTaxConfig()
  const { inflationAktivSparphase, inflationsrateSparphase, inflationAnwendungSparphase } = useInflationConfig()
  const simulationData = useSimulationSelector(selectSimulationData)

  const returnConfig = useReturnConfiguration(returnConfigSlice)

  const sensitivityConfig: SensitivityAnalysisConfig = useMemo(
    () => ({
      startYear: startEnd[0],
      endYear: startEnd[1],
      elements: sparplanElemente,
      steuerlast: steuerlast / 100,
      teilfreistellungsquote: teilfreistellungsquote / 100,
      simulationAnnual,
      freibetragPerYear,
      steuerReduzierenEndkapital: steuerReduzierenEndkapitalSparphase,
      inflationAktivSparphase,
      inflationsrateSparphase,
      inflationAnwendungSparphase,
    }),
    [
      startEnd,
      sparplanElemente,
      steuerlast,
      teilfreistellungsquote,
      simulationAnnual,
      freibetragPerYear,
      steuerReduzierenEndkapitalSparphase,
      inflationAktivSparphase,
      inflationsrateSparphase,
      inflationAnwendungSparphase,
    ],
  )

  return {
    simulationData,
    sparplanElemente,
    returnConfig,
    sensitivityConfig,
  }
}
