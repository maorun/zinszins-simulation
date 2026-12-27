import * as React from 'react'
import { CardTitle } from '../../../components/ui/card'
import { ChevronDown } from 'lucide-react'
import { cn } from '../../../lib/utils'
import type { BlackSwanEvent } from '@domain/black-swan-events'

interface BlackSwanHeaderProps extends React.HTMLAttributes<HTMLDivElement> {
  isEnabled: boolean
  selectedEvent: BlackSwanEvent | null
  eventYear: number
}

/**
 * Header for Black Swan event configuration with status indicator
 */
export const BlackSwanHeader = React.forwardRef<HTMLDivElement, BlackSwanHeaderProps>(
  ({ isEnabled, selectedEvent, eventYear, className, ...props }, ref) => {
    return (
      <div
        ref={ref}
        {...props}
        className={cn(
          'group flex items-center justify-between w-full cursor-pointer hover:bg-gray-50 rounded-md p-2 -m-2 transition-colors',
          className,
        )}
      >
        <CardTitle className="text-left flex items-center gap-2">
          🦢 Black Swan Ereignisse
          {isEnabled && selectedEvent && (
            <span className="text-sm font-normal text-red-600">
              ({selectedEvent.name} ab {eventYear})
            </span>
          )}
        </CardTitle>
        <ChevronDown className="h-5 w-5 text-gray-500 transition-transform duration-200 group-data-[state=open]:rotate-180" />
      </div>
    )
  },
)
BlackSwanHeader.displayName = 'BlackSwanHeader'
