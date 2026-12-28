import { useState, useCallback, useEffect, ReactNode, type Dispatch, type SetStateAction } from 'react'
import { DashboardPreferencesContext } from './DashboardPreferencesContext'
import {
  loadDashboardPreferences,
  saveDashboardPreferences,
  updateSectionVisibility as updateVisibility,
  updateSectionCollapsed as updateCollapsed,
  updateSectionOrder as updateOrder,
  isSectionVisible as checkSectionVisible,
  hideCardPreference,
  showCardPreference,
  showAllSectionsAndCards,
  applyMinimalistPreset as applyMinimalist,
  resetToDefaults,
  type DashboardPreferences,
  type DashboardSectionId,
} from '~/infrastructure/storage/dashboard-preferences'

interface DashboardPreferencesProviderProps {
  children: ReactNode
}

function useCardPreferencesActions(
  preferences: DashboardPreferences,
  setPreferences: Dispatch<SetStateAction<DashboardPreferences>>,
) {
  const isSectionVisible = useCallback(
    (sectionId: DashboardSectionId) => checkSectionVisible(preferences, sectionId),
    [preferences],
  )
  const isCardHidden = useCallback(
    (cardId: string) => (preferences.hiddenCards ?? []).some((card) => card.id === cardId),
    [preferences.hiddenCards],
  )
  const hideCard = useCallback(
    (cardId: string, title: string) => setPreferences((prev) => hideCardPreference(prev, cardId, title)),
    [setPreferences],
  )
  const showCard = useCallback(
    (cardId: string) => setPreferences((prev) => showCardPreference(prev, cardId)),
    [setPreferences],
  )
  const showAll = useCallback(() => setPreferences((prev) => showAllSectionsAndCards(prev)), [setPreferences])
  const applyMinimalistPreset = useCallback(() => setPreferences((prev) => applyMinimalist(prev)), [setPreferences])
  const resetPreferences = useCallback(() => setPreferences(resetToDefaults()), [setPreferences])

  return { isSectionVisible, isCardHidden, hideCard, showCard, showAll, applyMinimalistPreset, resetPreferences }
}

function useDashboardPreferencesValue() {
  const [preferences, setPreferences] = useState<DashboardPreferences>(() => loadDashboardPreferences())
  const [isLoading] = useState(false)

  useEffect(() => {
    setPreferences(loadDashboardPreferences())
  }, [])
  useEffect(() => {
    saveDashboardPreferences(preferences)
  }, [preferences])

  const updateSectionVisibility = useCallback((sectionId: DashboardSectionId, visible: boolean) => {
    setPreferences((prev) => updateVisibility(prev, sectionId, visible))
  }, [])
  const updateSectionCollapsed = useCallback((sectionId: DashboardSectionId, collapsed: boolean) => {
    setPreferences((prev) => updateCollapsed(prev, sectionId, collapsed))
  }, [])
  const updateSectionOrder = useCallback((sectionIds: DashboardSectionId[]) => {
    setPreferences((prev) => updateOrder(prev, sectionIds))
  }, [])

  const cardActions = useCardPreferencesActions(preferences, setPreferences)

  return {
    preferences,
    updateSectionVisibility,
    updateSectionCollapsed,
    updateSectionOrder,
    ...cardActions,
    isLoading,
  }
}

export function DashboardPreferencesProvider({ children }: DashboardPreferencesProviderProps) {
  const value = useDashboardPreferencesValue()
  return <DashboardPreferencesContext.Provider value={value}>{children}</DashboardPreferencesContext.Provider>
}
