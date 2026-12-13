import { Tabs, TabsList, TabsTrigger, TabsContent } from '../../components/ui/tabs'
import { SavingsPlan } from '~/features/savings-plan'
import { WithdrawalPlan } from '~/features/withdrawal'

interface SimulationModeSelectorProps {
  onTabChange?: (value: 'ansparen' | 'entnehmen') => void
}

const SimulationModeSelector = ({ onTabChange }: SimulationModeSelectorProps) => {
  return (
    <Tabs defaultValue="ansparen" onValueChange={value => onTabChange?.(value as 'ansparen' | 'entnehmen')}>
      <TabsList className="grid w-full grid-cols-2">
        <TabsTrigger value="ansparen">Ansparen</TabsTrigger>
        <TabsTrigger value="entnehmen">Entnehmen</TabsTrigger>
      </TabsList>
      <TabsContent value="ansparen" forceMount className="data-[state=inactive]:hidden">
        <SavingsPlan />
      </TabsContent>
      <TabsContent value="entnehmen" forceMount className="data-[state=inactive]:hidden">
        <WithdrawalPlan />
      </TabsContent>
    </Tabs>
  )
}

export default SimulationModeSelector
