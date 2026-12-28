import { useInflationConfig, usePerformSimulation, useReturnConfig, useSimulationSetters } from '~/state'
import { CollapsibleCard, CollapsibleCardContent, CollapsibleCardHeader } from '../../components/ui/collapsible-card'
import ReturnModeSelector from './return-configuration/ReturnModeSelector'
import InflationConfiguration from './return-configuration/InflationConfiguration'
import ReturnModeContent from './return-configuration/ReturnModeContent'
import { useReturnConfigurationHandlers } from './return-configuration/useReturnConfigurationHandlers'

const ReturnConfiguration = () => {
  const { returnMode, multiAssetConfig } = useReturnConfig()
  const { inflationAktivSparphase, inflationsrateSparphase, inflationAnwendungSparphase } = useInflationConfig()
  const {
    setReturnMode,
    setInflationAktivSparphase,
    setInflationsrateSparphase,
    setInflationAnwendungSparphase,
    setMultiAssetConfig,
  } = useSimulationSetters()
  const performSimulation = usePerformSimulation()

  const handlers = useReturnConfigurationHandlers({
    setReturnMode,
    setInflationAktivSparphase,
    setInflationsrateSparphase,
    setInflationAnwendungSparphase,
    setMultiAssetConfig,
    performSimulation,
  })

  return (
    <CollapsibleCard
      navigationId="return-configuration"
      navigationTitle="Rendite-Konfiguration (Sparphase)"
      navigationIcon="📈"
      sectionId="return-configuration"
    >
      <CollapsibleCardHeader>📈 Rendite-Konfiguration (Sparphase)</CollapsibleCardHeader>
      <CollapsibleCardContent>
        <ReturnModeSelector returnMode={returnMode} onReturnModeChange={handlers.handleReturnModeChange} />
        <InflationConfiguration
          inflationAktivSparphase={inflationAktivSparphase}
          inflationsrateSparphase={inflationsrateSparphase}
          inflationAnwendungSparphase={inflationAnwendungSparphase}
          onInflationAktivChange={handlers.handleInflationAktivChange}
          onInflationsrateChange={handlers.handleInflationsrateChange}
          onInflationAnwendungChange={handlers.handleInflationAnwendungChange}
        />
        <ReturnModeContent
          returnMode={returnMode}
          multiAssetConfig={multiAssetConfig}
          onMultiAssetConfigChange={handlers.handleMultiAssetConfigChange}
        />
      </CollapsibleCardContent>
    </CollapsibleCard>
  )
}

export default ReturnConfiguration
