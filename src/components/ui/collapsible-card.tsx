import * as React from 'react'
import { ChevronDown, EyeOff } from 'lucide-react'
import { NestingProvider } from '../../lib/nesting-context'
import { useNestingLevel } from '../../lib/nesting-utils'
import { Card, CardContent, CardContentProps, CardHeader, CardHeaderProps, CardProps, CardTitle } from './card'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from './collapsible'
import { useNavigationItem } from '../../hooks/useNavigationItem'
import { useOptionalDashboardPreferences } from '../../contexts/DashboardPreferencesContext'
import { useIsInsideHideableSection } from './hideable-section-context'
import type { DashboardSectionId } from '~/infrastructure/storage/dashboard-preferences'

interface CollapsibleCardHideContextValue {
  onHide?: () => void
}

const CollapsibleCardHideContext = React.createContext<CollapsibleCardHideContextValue | undefined>(undefined)

function extractTextFromNode(node: React.ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') {
    return String(node)
  }
  if (Array.isArray(node)) {
    return node.map(extractTextFromNode).join(' ')
  }
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) {
    if (node.type === CollapsibleCardContent || node.type === CollapsibleContent) {
      return ''
    }
    return extractTextFromNode(node.props.children)
  }
  return ''
}

function slugifyCardTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9äöüß]+/gi, '-')
    .replace(/^-+|-+$/g, '')
}

function resolveCardMetadata(
  hideId: string | undefined,
  navigationId: string | undefined,
  hideTitle: string | undefined,
  navigationTitle: string | undefined,
  titleProp: string | undefined,
  children: React.ReactNode,
): { cardId: string; cardTitle: string } {
  const rawTitle = hideTitle || navigationTitle || titleProp || extractTextFromNode(children)
  const cardTitle = rawTitle.replace(/\s+/g, ' ').trim()
  const cardId = hideId || navigationId || (cardTitle ? slugifyCardTitle(cardTitle) : '')
  return { cardId, cardTitle }
}

export interface CollapsibleCardHeaderProps extends CardHeaderProps {
  /** Custom className for the CardTitle */
  titleClassName?: string
  /** Custom className for the ChevronDown icon */
  iconClassName?: string
  /** Whether to use simplified padding (p-2 -m-2 instead of responsive) */
  simplifiedPadding?: boolean
}

export const CollapsibleCardHeader = React.forwardRef<HTMLDivElement, CollapsibleCardHeaderProps>(
  ({ children, titleClassName, iconClassName, simplifiedPadding, ...props }, ref) => {
    const nestingLevel = useNestingLevel()
    const hideContext = React.useContext(CollapsibleCardHideContext)

    const paddingClasses = simplifiedPadding
      ? 'p-2 -m-2'
      : 'p-3 -m-3 sm:p-2 sm:-m-2 min-h-[44px] sm:min-h-[36px] active:bg-gray-100 mobile-interactive'

    const defaultIconClasses = simplifiedPadding ? 'h-5 w-5' : 'h-5 w-5 sm:h-4 sm:w-4'

    return (
      <CardHeader nestingLevel={nestingLevel} {...props} ref={ref}>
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
              className={`flex items-center justify-between flex-1 min-w-0 cursor-pointer hover:bg-gray-50 dark:hover:bg-slate-800/70 rounded-md transition-colors group focus-visible:outline-2 focus-visible:outline-ring ${paddingClasses}`}
            >
              <CardTitle className={titleClassName}>{children}</CardTitle>
              <ChevronDown
                aria-hidden="true"
                className={`${iconClassName || defaultIconClasses} text-gray-500 dark:text-gray-400 transition-transform duration-200 group-data-[state=open]:rotate-180 shrink-0`}
              />
            </div>
          </CollapsibleTrigger>
          {hideContext?.onHide && (
            <button
              type="button"
              onClick={hideContext.onHide}
              aria-label="Bereich ausblenden"
              title="Bereich ausblenden"
              className="p-1.5 rounded-md text-gray-400 hover:text-gray-700 hover:bg-gray-200/70 dark:text-gray-400 dark:hover:text-gray-100 dark:hover:bg-slate-700/70 transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-ring"
            >
              <EyeOff className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </CardHeader>
    )
  },
)

export const CollapsibleCardContent = React.forwardRef<HTMLDivElement, CardContentProps>(
  ({ children, ...props }, ref) => {
    const nestingLevel = useNestingLevel()

    return (
      <CollapsibleCardHideContext.Provider value={undefined}>
        <CollapsibleContent>
          <CardContent nestingLevel={nestingLevel} {...props} ref={ref}>
            <NestingProvider level={nestingLevel}>
              <div className="form-grid space-y-4">{children}</div>
            </NestingProvider>
          </CardContent>
        </CollapsibleContent>
      </CollapsibleCardHideContext.Provider>
    )
  },
)

function isCardOrSectionHidden(
  canHide: boolean,
  dashboardPreferences: ReturnType<typeof useOptionalDashboardPreferences>,
  cardId: string,
  sectionId?: DashboardSectionId,
): boolean {
  if (!dashboardPreferences) {
    return false
  }
  const sectionHidden = sectionId ? !dashboardPreferences.isSectionVisible(sectionId) : false
  return sectionHidden || (canHide && dashboardPreferences.isCardHidden(cardId))
}

function getHideContextValue(
  hideable: boolean,
  isInsideHideableSection: boolean,
  dashboardPreferences: ReturnType<typeof useOptionalDashboardPreferences>,
  cardId: string,
  cardTitle: string,
  sectionId?: DashboardSectionId,
): { hidden: boolean; contextValue: CollapsibleCardHideContextValue } {
  const canHide = Boolean(hideable && !isInsideHideableSection && dashboardPreferences && cardId)
  const hidden = isCardOrSectionHidden(canHide, dashboardPreferences, cardId, sectionId)
  const contextValue: CollapsibleCardHideContextValue = {
    onHide: canHide ? () => dashboardPreferences?.hideCard(cardId, cardTitle || cardId) : undefined,
  }
  return { hidden, contextValue }
}

export const CollapsibleCard = React.forwardRef<
  HTMLDivElement,
  CardProps & {
    navigationId?: string
    navigationTitle?: string
    navigationIcon?: string
    navigationParentId?: string
    hideId?: string
    hideTitle?: string
    sectionId?: DashboardSectionId
    hideable?: boolean
    open?: boolean
    defaultOpen?: boolean
    onOpenChange?: (open: boolean) => void
  }
>(
  (
    {
      children,
      navigationId,
      navigationTitle,
      navigationIcon,
      navigationParentId,
      hideId,
      hideTitle,
      sectionId,
      hideable = true,
      open,
      defaultOpen = false,
      onOpenChange,
      ...props
    },
    ref,
  ) => {
    const nestingLevel = useNestingLevel()
    const dashboardPreferences = useOptionalDashboardPreferences()
    const isInsideHideableSection = useIsInsideHideableSection()
    const navigationRef = useNavigationItem({
      id: navigationId || '',
      title: navigationTitle || '',
      icon: navigationIcon,
      parentId: navigationParentId,
      level: nestingLevel,
    })

    const titleProp = typeof props.title === 'string' ? props.title : undefined
    const { cardId, cardTitle } = resolveCardMetadata(hideId, navigationId, hideTitle, navigationTitle, titleProp, children)
    const { hidden, contextValue } = getHideContextValue(hideable, isInsideHideableSection, dashboardPreferences, cardId, cardTitle, sectionId)

    if (hidden) {
      return null
    }

    return (
      <CollapsibleCardHideContext.Provider value={contextValue}>
        <Collapsible open={open} defaultOpen={defaultOpen} onOpenChange={onOpenChange}>
          <Card nestingLevel={nestingLevel} {...props} ref={navigationId ? navigationRef : ref}>
            {children}
          </Card>
        </Collapsible>
      </CollapsibleCardHideContext.Provider>
    )
  },
)
