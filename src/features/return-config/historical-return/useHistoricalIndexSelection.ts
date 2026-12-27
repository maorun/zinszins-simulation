import { useState } from 'react'
import { usePerformSimulation, useReturnConfig, useSimulationSetters } from '~/state'

/**
 * Custom hook for managing historical index selection state and actions
 */
export const useHistoricalIndexSelection = () => {
  const { historicalIndex } = useReturnConfig()
  const { setHistoricalIndex } = useSimulationSetters()
  const performSimulation = usePerformSimulation()

  const [selectedIndexId, setSelectedIndexId] = useState(historicalIndex || 'dax')

  const handleIndexChange = (indexId: string) => {
    setSelectedIndexId(indexId)
    setHistoricalIndex(indexId)
    performSimulation()
  }

  return {
    selectedIndexId,
    handleIndexChange,
  }
}
