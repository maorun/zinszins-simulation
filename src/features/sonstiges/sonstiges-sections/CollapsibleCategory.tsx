import { ReactNode, useState } from 'react'
import { Card, CardHeader, CardTitle, CardContent } from '../../../components/ui/card'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '../../../components/ui/collapsible'
import { ChevronDown, EyeOff } from 'lucide-react'
import { NestingProvider } from '../../../lib/nesting-context'
import { useOptionalDashboardPreferences } from '../../../contexts/DashboardPreferencesContext'

interface CollapsibleCategoryProps {
  title: string
  icon?: string
  children: ReactNode
  defaultOpen?: boolean
  nestingLevel?: number
  hideId?: string
  hideable?: boolean
}

function slugifyTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9äöüß]+/gi, '-')
    .replace(/^-+|-+$/g, '')
}

function CategoryHeaderContent({
  title,
  icon,
  onHide,
}: {
  title: string
  icon?: string
  onHide?: () => void
}) {
  return (
    <div className="flex items-center justify-between w-full gap-1">
      <CollapsibleTrigger asChild>
        <div
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              e.currentTarget.click()
            }
          }}
          className="flex items-center justify-between flex-1 min-w-0 cursor-pointer hover:bg-gray-50 rounded-md p-2 -m-2 transition-colors group focus-visible:outline-2 focus-visible:outline-ring"
        >
          <CardTitle className="text-left">
            {icon && `${icon} `}
            {title}
          </CardTitle>
          <ChevronDown
            aria-hidden="true"
            className="h-5 w-5 text-gray-500 transition-transform duration-200 group-data-[state=open]:rotate-180 shrink-0"
          />
        </div>
      </CollapsibleTrigger>
      {onHide && (
        <button
          type="button"
          onClick={onHide}
          aria-label={`${title} ausblenden`}
          title={`${title} ausblenden`}
          className="p-1.5 rounded-md text-gray-400 hover:text-gray-700 hover:bg-gray-200/70 transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-ring"
        >
          <EyeOff className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </div>
  )
}

function resolveCategoryHideHandler(
  hideable: boolean,
  prefs: ReturnType<typeof useOptionalDashboardPreferences>,
  cardId: string,
  title: string,
): (() => void) | undefined {
  if (!hideable || !prefs) {
    return undefined
  }
  return () => prefs.hideCard(cardId, title)
}

export function CollapsibleCategory({
  title,
  icon,
  children,
  defaultOpen = false,
  nestingLevel = 0,
  hideId,
  hideable = true,
}: CollapsibleCategoryProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen)
  const prefs = useOptionalDashboardPreferences()
  const cardId = hideId || `category-${slugifyTitle(title)}`
  const onHide = resolveCategoryHideHandler(hideable, prefs, cardId, title)

  if (hideable && prefs?.isCardHidden(cardId)) {
    return null
  }

  return (
    <Card nestingLevel={nestingLevel} className="mb-4">
      <Collapsible open={isOpen} onOpenChange={setIsOpen}>
        <CardHeader nestingLevel={nestingLevel}>
          <CategoryHeaderContent title={title} icon={icon} onHide={onHide} />
        </CardHeader>
        <CollapsibleContent>
          <CardContent nestingLevel={nestingLevel}>
            <NestingProvider level={nestingLevel + 1}>
              <div className="space-y-4">{children}</div>
            </NestingProvider>
          </CardContent>
        </CollapsibleContent>
      </Collapsible>
    </Card>
  )
}
