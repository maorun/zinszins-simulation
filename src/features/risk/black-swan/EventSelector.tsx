import { useId } from 'react'
import { Label } from '../../../components/ui/label'
import { RadioGroup, RadioGroupItem } from '../../../components/ui/radio-group'
import type { BlackSwanEvent, BlackSwanEventId } from '@domain/black-swan-events'

interface EventSelectorProps {
  selectedEventId: BlackSwanEventId | 'none'
  availableEvents: BlackSwanEvent[]
  onEventChange: (eventId: BlackSwanEventId) => void
}

/**
 * Selector for choosing which Black Swan event to simulate
 */
export function EventSelector({ selectedEventId, availableEvents, onEventChange }: EventSelectorProps) {
  const idPrefix = useId()

  const handleValueChange = (value: string) => {
    onEventChange(value as BlackSwanEventId)
  }

  return (
    <div className="space-y-3">
      <Label>Ereignis auswählen</Label>
      <RadioGroup value={selectedEventId} onValueChange={handleValueChange}>
        {availableEvents.map(event => {
          const itemId = `${idPrefix}-event-${event.id}`
          return (
            <div key={event.id} className="flex items-center space-x-2">
              <RadioGroupItem value={event.id} id={itemId} />
              <Label htmlFor={itemId} className="font-normal cursor-pointer">
                {event.name}
              </Label>
            </div>
          )
        })}
      </RadioGroup>
    </div>
  )
}
