import { useReturnConfig, useSimulationResults } from '~/state'
import { MonteCarloAnalysisDisplay } from '~/features/risk'
import type { RandomReturnConfig } from '@domain/types/returns'

const SavingsPhaseMonteCarloAnalysis = () => {
  const { simulationData } = useSimulationResults()
  const { averageReturn, standardDeviation, randomSeed } = useReturnConfig()

  if (!simulationData) return null

  const config: RandomReturnConfig = {
    averageReturn: averageReturn / 100,
    standardDeviation: standardDeviation / 100,
    seed: randomSeed,
  }

  return <MonteCarloAnalysisDisplay config={config} title="Monte Carlo Analyse" phaseTitle="Ansparphase" />
}

export default SavingsPhaseMonteCarloAnalysis
