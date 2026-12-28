import type { ReactNode } from 'react'
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/card'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '../../components/ui/collapsible'
import { ChevronDown } from 'lucide-react'
import { NestingProvider } from '../../lib/nesting-context'
import { useLifePlanning, useGoalsAndInsurance, useSimulationUpdate } from '~/state'
import { useNavigationItem } from '../../hooks/useNavigationItem'
import TimeRangeConfiguration from './TimeRangeConfiguration'
import { TaxConfiguration } from '~/features/tax'
import SimulationConfiguration from './SimulationConfiguration'
import { BenchmarkConfiguration } from '~/features/return-config'

interface SimulationParametersProps {
  taxTools?: ReactNode
  einkommensteuersatz?: number
  onEinkommensteuersatzChange?: (value: number) => void
}

function SimulationParametersHeader() {
  return (
    <CardHeader nestingLevel={0}>
      <CollapsibleTrigger asChild>
        <div className="flex items-center justify-between w-full cursor-pointer hover:bg-gray-50 rounded-md p-2 -m-2 transition-colors group">
          <CardTitle className="text-left">⚙️ Konfiguration</CardTitle>
          <div className="flex items-center gap-2">
            <ChevronDown className="h-5 w-5 text-gray-500 transition-transform duration-200 group-data-[state=open]:rotate-180" />
          </div>
        </div>
      </CollapsibleTrigger>
    </CardHeader>
  )
}

const SimulationParameters = ({
  taxTools,
  einkommensteuersatz,
  onEinkommensteuersatzChange,
}: SimulationParametersProps = {}) => {
  const { planningMode } = useLifePlanning()
  const { benchmarkConfig } = useGoalsAndInsurance()
  const update = useSimulationUpdate()
  const navigationRef = useNavigationItem({
    id: 'configuration',
    title: 'Konfiguration',
    icon: '⚙️',
    level: 0,
  })

  return (
    <Card nestingLevel={0} className="mb-4" ref={navigationRef}>
      <Collapsible defaultOpen={false}>
        <SimulationParametersHeader />
        <CollapsibleContent>
          <CardContent nestingLevel={0}>
            <NestingProvider level={0}>
              <div className="form-grid">
                <SimulationConfiguration />
                <TimeRangeConfiguration />
                <TaxConfiguration
                  planningMode={planningMode}
                  einkommensteuersatz={einkommensteuersatz}
                  onEinkommensteuersatzChange={onEinkommensteuersatzChange}
                >
                  {taxTools}
                </TaxConfiguration>
                <BenchmarkConfiguration
                  benchmarkConfig={benchmarkConfig}
                  onBenchmarkConfigChange={config => update({ benchmarkConfig: config })}
                  nestingLevel={1}
                />
              </div>
            </NestingProvider>
          </CardContent>
        </CollapsibleContent>
      </Collapsible>
    </Card>
  )
}

export default SimulationParameters
