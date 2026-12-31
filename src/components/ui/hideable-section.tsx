import type { ReactNode } from 'react'
import { EyeOff } from 'lucide-react'
import { useOptionalDashboardPreferences } from '../../contexts/DashboardPreferencesContext'
import type { DashboardSectionId } from '~/infrastructure/storage/dashboard-preferences'
import { HideableSectionContext } from './hideable-section-context'

interface HideableSectionProps {
  id: string
  title: string
  sectionId?: DashboardSectionId
  children: ReactNode
}

/**
 * Wrapper that makes any dashboard section/card directly hideable via an EyeOff button
 * and respects DashboardPreferences section & card visibility.
 */
export function HideableSection({ id, title, sectionId, children }: HideableSectionProps) {
  const prefs = useOptionalDashboardPreferences()

  const sectionVisible = sectionId && prefs ? prefs.isSectionVisible(sectionId) : true
  const cardHidden = prefs ? prefs.isCardHidden(id) : false

  if (!sectionVisible || cardHidden) {
    return null
  }

  return (
    <HideableSectionContext.Provider value={true}>
      <div className="group/hideable" data-hideable-section={id}>
        {prefs && (
          <div className="flex justify-end mb-1 print:hidden">
            <button
              type="button"
              onClick={() => prefs.hideCard(id, title)}
              aria-label={`${title} ausblenden`}
              title={`${title} ausblenden`}
              className="inline-flex items-center gap-1 rounded-md border border-gray-200 bg-white/95 px-2 py-1 text-xs text-gray-600 opacity-90 shadow-2xs transition-opacity hover:bg-gray-100 hover:text-gray-900 hover:opacity-100 dark:border-slate-700 dark:bg-slate-800/95 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white print:hidden"
            >
              <EyeOff className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Ausblenden</span>
            </button>
          </div>
        )}
        {children}
      </div>
    </HideableSectionContext.Provider>
  )
}
