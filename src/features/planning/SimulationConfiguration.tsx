import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/card'
import { Button } from '../../components/ui/button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '../../components/ui/collapsible'
import { ChevronDown } from 'lucide-react'
import { useSavingsPlan, useSimulationUpdate } from '~/state'
import { useNestingLevel } from '../../lib/nesting-utils'
import { convertSparplanToElements } from '@domain/sparplan-utils'
import CalculationModeSwitch from './CalculationModeSwitch'

const SimulationConfiguration = () => {
  const { simulationAnnual, sparplan, startEnd } = useSavingsPlan()
  const update = useSimulationUpdate()
  const nestingLevel = useNestingLevel()

  return (
    <Collapsible defaultOpen={false}>
      <Card nestingLevel={nestingLevel} className="mb-4">
        <CollapsibleTrigger asChild>
          <Button variant="ghost" className="w-full justify-between p-0" asChild>
            <CardHeader nestingLevel={nestingLevel} className="cursor-pointer hover:bg-gray-50/50">
              <div className="flex items-center justify-between w-full">
                <CardTitle>⚙️ Simulation-Konfiguration</CardTitle>
                <ChevronDown className="h-4 w-4 transition-transform duration-200 group-data-[state=open]:rotate-180" />
              </div>
            </CardHeader>
          </Button>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <CardContent nestingLevel={nestingLevel}>
            <div className="space-y-4">
              <CalculationModeSwitch
                simulationAnnual={simulationAnnual}
                onToggle={checked => {
                  const value: import('@domain/types/simulation').SimulationAnnualType = checked ? 'monthly' : 'yearly'
                  update({
                    simulationAnnual: value,
                    sparplanElemente: convertSparplanToElements(sparplan, startEnd, value),
                  })
                }}
              />
            </div>
          </CardContent>
        </CollapsibleContent>
      </Card>
    </Collapsible>
  )
}

export default SimulationConfiguration
