import { Eye, Plus } from 'lucide-react'
import { Button } from '../../components/ui/button'
import { useOptionalDashboardPreferences } from '../../contexts/DashboardPreferencesContext'
import type { DashboardSectionId, HiddenCardEntry, SectionPreference } from '~/infrastructure/storage/dashboard-preferences'
import { SECTION_LABELS } from './dashboard-customization/section-labels'

function HiddenSectionChips({
  hiddenSections,
  onShowSection,
}: {
  hiddenSections: SectionPreference[]
  onShowSection: (id: DashboardSectionId, visible: boolean) => void
}) {
  return (
    <>
      {hiddenSections.map((section) => (
        <Button
          key={`section-${section.id}`}
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onShowSection(section.id, true)}
          className="h-7 px-2 text-xs gap-1 bg-white dark:bg-slate-800"
          title={`${SECTION_LABELS[section.id]} wieder einblenden`}
        >
          <Plus className="h-3 w-3" />
          {SECTION_LABELS[section.id]}
        </Button>
      ))}
    </>
  )
}

function HiddenCardChips({
  hiddenCards,
  onShowCard,
}: {
  hiddenCards: HiddenCardEntry[]
  onShowCard: (id: string) => void
}) {
  return (
    <>
      {hiddenCards.map((card) => (
        <Button
          key={`card-${card.id}`}
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onShowCard(card.id)}
          className="h-7 px-2 text-xs gap-1 bg-white dark:bg-slate-800"
          title={`${card.title} wieder einblenden`}
        >
          <Plus className="h-3 w-3" />
          {card.title}
        </Button>
      ))}
    </>
  )
}

/**
 * Compact bar showing hidden sections and cards so users can gradually re-enable individual elements.
 */
export function HiddenSectionsBar() {
  const prefs = useOptionalDashboardPreferences()
  if (!prefs) {
    return null
  }

  const hiddenSections = prefs.preferences.sections.filter((s) => !s.visible)
  const hiddenCards = prefs.preferences.hiddenCards ?? []
  const totalHidden = hiddenSections.length + hiddenCards.length

  if (totalHidden === 0) {
    return null
  }

  return (
    <div
      data-testid="hidden-sections-bar"
      className="mb-3 sm:mb-4 rounded-lg border border-dashed border-gray-300 dark:border-slate-700 bg-gray-50/80 dark:bg-slate-900/80 p-2.5 text-xs sm:text-sm print:hidden"
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-medium text-gray-700 dark:text-slate-200 flex items-center gap-1.5">
          <Eye className="h-3.5 w-3.5 text-gray-500 dark:text-slate-400" />
          Ausgeblendet ({totalHidden}):
        </span>

        <HiddenSectionChips hiddenSections={hiddenSections} onShowSection={prefs.updateSectionVisibility} />
        <HiddenCardChips hiddenCards={hiddenCards} onShowCard={prefs.showCard} />

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={prefs.showAll}
          className="h-7 px-2 text-xs text-blue-700 dark:text-blue-400 hover:text-blue-900 dark:hover:text-blue-300 ml-auto"
        >
          Alle einblenden
        </Button>
      </div>
    </div>
  )
}
