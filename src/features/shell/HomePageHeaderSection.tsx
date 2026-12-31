import { Button } from '../../components/ui/button'
import Header from './Header'
import { DashboardCustomization } from './DashboardCustomization'
import { HiddenSectionsBar } from './HiddenSectionsBar'
import { useDashboardPreferences } from '../../contexts/DashboardPreferencesContext'
import {
  STICKY_FOOTER_CARD_ID,
  STICKY_FOOTER_CARD_TITLE,
  STICKY_HEADER_CARD_ID,
  STICKY_HEADER_CARD_TITLE,
} from '~/infrastructure/storage/dashboard-preferences'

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
    isCardHidden,
    hideCard,
    showCard,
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
          stickyHeaderVisible={!isCardHidden(STICKY_HEADER_CARD_ID)}
          stickyFooterVisible={!isCardHidden(STICKY_FOOTER_CARD_ID)}
          onStickyHeaderVisibilityChange={(visible) =>
            visible ? showCard(STICKY_HEADER_CARD_ID) : hideCard(STICKY_HEADER_CARD_ID, STICKY_HEADER_CARD_TITLE)
          }
          onStickyFooterVisibilityChange={(visible) =>
            visible ? showCard(STICKY_FOOTER_CARD_ID) : hideCard(STICKY_FOOTER_CARD_ID, STICKY_FOOTER_CARD_TITLE)
          }
          onApplyMinimalist={applyMinimalistPreset}
          onShowAll={showAll}
          onReset={resetPreferences}
        />
      </div>

      <HiddenSectionsBar />
    </>
  )
}
