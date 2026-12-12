import { useState } from 'react'
import { convertSparplanToElements } from '@domain/sparplan-utils'
import type { SavedConfiguration } from '~/infrastructure/storage/config-storage'
import type { Sparplan, SparplanElement } from '@domain/types/sparplan'
import type { SimulationAnnualType } from '@domain/types/simulation'

export interface SavingsPlanStateConfig {
  initialConfig: SavedConfiguration
}

export function useSavingsPlanState(config: SavingsPlanStateConfig) {
  const { initialConfig } = config

  const [startEnd, setStartEnd] = useState<[number, number]>(initialConfig.startEnd)
  const [sparplan, setSparplan] = useState<Sparplan[]>(initialConfig.sparplan)
  const [simulationAnnual, setSimulationAnnual] = useState<SimulationAnnualType>(initialConfig.simulationAnnual)
  const [sparplanElemente, setSparplanElemente] = useState<SparplanElement[]>(
    convertSparplanToElements(initialConfig.sparplan, initialConfig.startEnd, initialConfig.simulationAnnual),
  )

  return {
    startEnd,
    setStartEnd,
    sparplan,
    setSparplan,
    simulationAnnual,
    setSimulationAnnual,
    sparplanElemente,
    setSparplanElemente,
  }
}
