import { Button } from '../../components/ui/button'
import Header from './Header'
import { DashboardCustomization } from './DashboardCustomization'
import { HiddenSectionsBar } from './HiddenSectionsBar'
import { useDashboardPreferences } from '../../contexts/DashboardPreferencesContext'

interface HomePageHeaderSectionProps {
  handleRecalculate: () => void
}

/**
 * Header section of the HomePage
 * Includes the main header and recalculation button
 */
export function HomePageHeaderSection({ handleRecalculate }: HomePageHeaderSectionProps) {
  const {
    preferences,
    updateSectionVisibility,
    updateSectionOrder,
    applyMinimalistPreset,
    showAll,
    resetPreferences,
  } = useDashboardPreferences()

  return (
    <>
      <Header />

      <div className="flex gap-2 mb-3 sm:mb-4 flex-col sm:flex-row print:hidden">
        <Button onClick={handleRecalculate} className="flex-1" variant="default">
          🔄 Neu berechnen
        </Button>

        <DashboardCustomization
          preferences={preferences.sections}
          onVisibilityChange={updateSectionVisibility}
          onOrderChange={updateSectionOrder}
          onApplyMinimalist={applyMinimalistPreset}
          onShowAll={showAll}
          onReset={resetPreferences}
        />
      </div>

      <HiddenSectionsBar />
    </>
  )
}
