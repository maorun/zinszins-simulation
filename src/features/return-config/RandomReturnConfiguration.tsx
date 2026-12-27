import { usePerformSimulation, useReturnConfig, useSimulationSetters } from '~/state'
import AverageReturnSlider from './AverageReturnSlider'
import RandomSeedInput from './RandomSeedInput'
import StandardDeviationSlider from './StandardDeviationSlider'

const RandomReturnConfiguration = () => {
  const { averageReturn, standardDeviation, randomSeed } = useReturnConfig()
  const { setAverageReturn, setStandardDeviation, setRandomSeed } = useSimulationSetters()
  const performSimulation = usePerformSimulation()

  return (
    <div className="space-y-6">
      <AverageReturnSlider
        averageReturn={averageReturn}
        setAverageReturn={setAverageReturn}
        performSimulation={performSimulation}
      />

      <StandardDeviationSlider
        standardDeviation={standardDeviation}
        setStandardDeviation={setStandardDeviation}
        performSimulation={performSimulation}
      />

      <RandomSeedInput randomSeed={randomSeed} setRandomSeed={setRandomSeed} performSimulation={performSimulation} />
    </div>
  )
}

export default RandomReturnConfiguration
