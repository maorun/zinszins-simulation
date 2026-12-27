import { useRef } from 'react'
import { HomePageLayout } from '~/features/shell'

import { SimulationProvider } from '../contexts/SimulationContext'
import { NavigationProvider } from '../contexts/NavigationContext'
import { DashboardPreferencesProvider } from '../contexts/DashboardPreferencesProvider'
import { useSimulationSelector, type SimulationStoreState } from '~/state'

const selectIsLoading = (state: SimulationStoreState) => state.isLoading

const HomePageContent = () => {
  const overviewRef = useRef<HTMLDivElement>(null)
  const isLoading = useSimulationSelector(selectIsLoading)

  return <HomePageLayout overviewRef={overviewRef} isLoading={isLoading} />
}

export default function HomePage() {
  return (
    <DashboardPreferencesProvider>
      <SimulationProvider>
        <NavigationProvider>
          <HomePageContent />
        </NavigationProvider>
      </SimulationProvider>
    </DashboardPreferencesProvider>
  )
}
