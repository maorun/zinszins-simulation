import { Card, CardContent } from '../../components/ui/card'
import { Collapsible, CollapsibleContent } from '../../components/ui/collapsible'
import { CollapsibleCardHeader } from '../../components/ui/collapsible-card'
import { MonteCarloResults } from './MonteCarloResults'
import { useReturnConfig, useSimulationResults } from '~/state'
import { unique } from '../../utils/array-utils'

const MonteCarloAnalysis = () => {
  const { simulationData } = useSimulationResults()
  const { averageReturn, standardDeviation, randomSeed } = useReturnConfig()

  if (!simulationData) return null

  const data = unique(
    simulationData
      ? simulationData.sparplanElements
          .flatMap(v => (v.simulation ? Object.keys(v.simulation) : []))
          .map(Number)
          .filter((v: number) => !isNaN(v))
      : [],
  ) as number[]

  // Calculate current portfolio value from the latest simulation data
  let portfolioValue: number | undefined
  if (simulationData.sparplanElements.length > 0 && data.length > 0) {
    // Get the latest year from the simulation
    const latestYear = Math.max(...data)
    // Sum up endkapital from all sparplan elements for the latest year
    portfolioValue = simulationData.sparplanElements.reduce((sum, element) => {
      const yearData = element.simulation[latestYear]
      return sum + (yearData?.endkapital || 0)
    }, 0)
  }

  return (
    <Card className="mb-4">
      <Collapsible defaultOpen={false}>
        <CollapsibleCardHeader titleClassName="text-left" simplifiedPadding>
          🎲 Monte Carlo Analyse
        </CollapsibleCardHeader>
        <CollapsibleContent>
          <CardContent>
            <MonteCarloResults
              years={data}
              accumulationConfig={{
                averageReturn: averageReturn / 100,
                standardDeviation: standardDeviation / 100,
                seed: randomSeed,
              }}
              withdrawalConfig={{
                averageReturn: 0.05, // Default 5% for withdrawal phase (more conservative)
                standardDeviation: 0.12, // Default 12% volatility (more conservative)
                seed: randomSeed,
              }}
              portfolioValue={portfolioValue}
            />
          </CardContent>
        </CollapsibleContent>
      </Collapsible>
    </Card>
  )
}

export default MonteCarloAnalysis
