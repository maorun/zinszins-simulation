import { useSimulationResults, useReturnConfig } from '~/state'
import { MonteCarloAnalysisDisplay } from '~/features/risk'
import type { RandomReturnConfig } from '@domain/types/returns'

const WithdrawalPhaseMonteCarloAnalysis = () => {
  const { simulationData } = useSimulationResults()
  const { randomSeed } = useReturnConfig()

  if (!simulationData) return null

  const config: RandomReturnConfig = {
    averageReturn: 0.05, // Default 5% for withdrawal phase (more conservative)
    standardDeviation: 0.12, // Default 12% volatility (more conservative)
    seed: randomSeed,
  }

  return <MonteCarloAnalysisDisplay config={config} title="Monte Carlo Analyse" phaseTitle="Entnahmephase" />
}

export default WithdrawalPhaseMonteCarloAnalysis
