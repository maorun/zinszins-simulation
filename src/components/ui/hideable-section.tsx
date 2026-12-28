import type { ReactNode } from 'react'
import { EyeOff } from 'lucide-react'
import { useOptionalDashboardPreferences } from '../../contexts/DashboardPreferencesContext'
import type { DashboardSectionId } from '~/infrastructure/storage/dashboard-preferences'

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
    <div className="relative group/hideable" data-hideable-section={id}>
      {prefs && (
        <button
          type="button"
          onClick={() => prefs.hideCard(id, title)}
          aria-label={`${title} ausblenden`}
          title={`${title} ausblenden`}
          className="absolute top-2.5 right-2.5 z-10 inline-flex items-center gap-1 rounded-md border border-gray-200 bg-white/90 px-2 py-1 text-xs text-gray-500 opacity-80 shadow-2xs transition-opacity hover:bg-gray-100 hover:text-gray-800 hover:opacity-100 sm:opacity-60 sm:group-hover/hideable:opacity-100"
        >
          <EyeOff className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Ausblenden</span>
        </button>
      )}
      {children}
    </div>
  )
}
