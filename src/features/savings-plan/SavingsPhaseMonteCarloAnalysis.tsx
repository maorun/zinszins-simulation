import { useSimulation } from '../../contexts/useSimulation'
import MonteCarloAnalysisDisplay from '../../components/MonteCarloAnalysisDisplay'
import type { RandomReturnConfig } from '@domain/types/returns'

const SavingsPhaseMonteCarloAnalysis = () => {
  const { simulationData, averageReturn, standardDeviation, randomSeed } = useSimulation()

  if (!simulationData) return null

  const config: RandomReturnConfig = {
    averageReturn: averageReturn / 100,
    standardDeviation: standardDeviation / 100,
    seed: randomSeed,
  }

  return <MonteCarloAnalysisDisplay config={config} title="Monte Carlo Analyse" phaseTitle="Ansparphase" />
}

export default SavingsPhaseMonteCarloAnalysis
