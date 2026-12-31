/**
 * Dashboard Preferences Storage
 *
 * This module handles storing and retrieving user preferences for dashboard customization
 * in localStorage. Users can control which sections are visible, collapsed, and their order.
 */

import { loadFromStorage, saveToStorage, removeFromStorage } from './storage-helpers'
import { logWarning } from '~/utils/logger'

const DASHBOARD_PREFERENCES_KEY = 'dashboard-preferences'
const STORAGE_VERSION = 1

/**
 * Dashboard section identifiers
 */
export type DashboardSectionId =
  | 'introduction'
  | 'zeitspanne'
  | 'sparplan-eingabe'
  | 'return-configuration'
  | 'tax-configuration'
  | 'simulation-results'
  | 'withdrawal-planning'
  | 'monte-carlo-analysis'
  | 'special-events'
  | 'data-export'
  | 'global-planning'
  | 'risk-analysis'
  | 'behavioral-finance'

/**
 * Preferences for a single dashboard section
 */
export interface SectionPreference {
  /** Unique identifier for the section */
  id: DashboardSectionId
  /** Whether the section is visible in the dashboard */
  visible: boolean
  /** Whether the section is currently collapsed (when visible) */
  collapsed: boolean
  /** Display order position (lower numbers appear first) */
  order: number
}

/**
 * Entry for an individually hidden collapsible card/area
 */
export interface HiddenCardEntry {
  /** Stable identifier for the card */
  id: string
  /** Display title for re-enabling the card */
  title: string
}

export const STICKY_HEADER_CARD_ID = 'sticky-header'
export const STICKY_HEADER_CARD_TITLE = 'Sticky-Header'
export const STICKY_FOOTER_CARD_ID = 'sticky-footer'
export const STICKY_FOOTER_CARD_TITLE = 'Sticky-Footer'

const INDEPENDENT_STICKY_CARD_IDS: ReadonlySet<string> = new Set([STICKY_HEADER_CARD_ID, STICKY_FOOTER_CARD_ID])

/**
 * Complete dashboard preferences state
 */
export interface DashboardPreferences {
  /** Version number for handling future changes */
  version: number
  /** Preferences for all dashboard sections */
  sections: SectionPreference[]
  /** Individually hidden collapsible cards */
  hiddenCards?: HiddenCardEntry[]
  /** Timestamp of last update */
  lastUpdated: number
}

/**
 * Core sections kept visible in the minimalist preset
 */
export const MINIMALIST_VISIBLE_SECTIONS: ReadonlySet<DashboardSectionId> = new Set([
  'introduction',
  'zeitspanne',
  'sparplan-eingabe',
  'return-configuration',
  'simulation-results',
  'withdrawal-planning',
])

/**
 * Secondary cards hidden when activating the minimalist preset
 */
export const MINIMALIST_HIDDEN_CARDS: HiddenCardEntry[] = [
  { id: 'scenario-management', title: 'Szenario-Verwaltung' },
  { id: 'milestone-tracker', title: 'Finanzielle Meilensteine' },
  { id: 'custom-goal-tracker', title: 'Individuelle Sparziele' },
  { id: 'emergency-fund', title: 'Notgroschen & Liquiditätsreserve' },
  { id: 'tutorials', title: 'Interaktive Tutorials' },
  { id: 'grundeinstellungen', title: 'Grundeinstellungen' },
  { id: 'market-psychology', title: 'Marktpsychologie-Indikatoren' },
  { id: 'three-d-visualization', title: '3D-Visualisierung' },
  { id: 'real-estate-analyses', title: 'Immobilien-Analysen' },
  { id: 'analysen-werkzeuge', title: 'Analysen & Werkzeuge' },
]

/**
 * Default section preferences with reasonable defaults
 */
export const DEFAULT_SECTION_PREFERENCES: SectionPreference[] = [
  { id: 'introduction', visible: true, collapsed: false, order: 0 },
  { id: 'zeitspanne', visible: true, collapsed: false, order: 1 },
  { id: 'sparplan-eingabe', visible: true, collapsed: false, order: 2 },
  { id: 'return-configuration', visible: true, collapsed: false, order: 3 },
  { id: 'tax-configuration', visible: true, collapsed: false, order: 4 },
  { id: 'simulation-results', visible: true, collapsed: false, order: 5 },
  { id: 'withdrawal-planning', visible: true, collapsed: false, order: 6 },
  { id: 'monte-carlo-analysis', visible: true, collapsed: false, order: 7 },
  { id: 'special-events', visible: true, collapsed: false, order: 8 },
  { id: 'risk-analysis', visible: true, collapsed: false, order: 9 },
  { id: 'behavioral-finance', visible: true, collapsed: false, order: 10 },
  { id: 'global-planning', visible: true, collapsed: false, order: 11 },
  { id: 'data-export', visible: true, collapsed: false, order: 12 },
]

/**
 * Get default dashboard preferences
 */
export function getDefaultPreferences(): DashboardPreferences {
  return {
    version: STORAGE_VERSION,
    sections: DEFAULT_SECTION_PREFERENCES.map((section) => ({ ...section })),
    hiddenCards: [],
    lastUpdated: Date.now(),
  }
}

/**
 * Load dashboard preferences from localStorage
 */
export function loadDashboardPreferences(): DashboardPreferences {
  const stored = loadFromStorage<DashboardPreferences>(DASHBOARD_PREFERENCES_KEY)
  
  if (!stored) {
    return getDefaultPreferences()
  }

  // Validate version
  if (stored.version !== STORAGE_VERSION) {
    logWarning('Dashboard preferences version mismatch, using defaults', 'dashboard-preferences')
    return getDefaultPreferences()
  }

  // Validate structure
  if (!stored.sections || !Array.isArray(stored.sections)) {
    logWarning('Invalid dashboard preferences structure, using defaults', 'dashboard-preferences')
    return getDefaultPreferences()
  }

  // Merge with defaults to ensure all sections are present
  const mergedSections = mergeSectionsWithDefaults(stored.sections)
  const hiddenCards = Array.isArray(stored.hiddenCards)
    ? stored.hiddenCards.filter((card): card is HiddenCardEntry => Boolean(card && card.id && card.title))
    : []

  return {
    ...stored,
    sections: mergedSections,
    hiddenCards,
  }
}

/**
 * Merge stored preferences with defaults to ensure all sections are present
 */
function mergeSectionsWithDefaults(storedSections: SectionPreference[]): SectionPreference[] {
  const merged = new Map<DashboardSectionId, SectionPreference>()

  // Start with defaults
  DEFAULT_SECTION_PREFERENCES.forEach((section) => {
    merged.set(section.id, { ...section })
  })

  // Override with stored preferences
  storedSections.forEach((section) => {
    if (merged.has(section.id)) {
      merged.set(section.id, section)
    }
  })

  // Convert back to array and sort by order
  return Array.from(merged.values()).sort((a, b) => a.order - b.order)
}

/**
 * Save dashboard preferences to localStorage
 */
export function saveDashboardPreferences(preferences: DashboardPreferences): void {
  const dataToSave: DashboardPreferences = {
    ...preferences,
    version: STORAGE_VERSION,
    lastUpdated: Date.now(),
  }
  saveToStorage(DASHBOARD_PREFERENCES_KEY, dataToSave)
}

/**
 * Clear dashboard preferences from localStorage
 */
export function clearDashboardPreferences(): void {
  removeFromStorage(DASHBOARD_PREFERENCES_KEY)
}

/**
 * Check if dashboard preferences exist in localStorage
 */
export function hasSavedPreferences(): boolean {
  return loadFromStorage(DASHBOARD_PREFERENCES_KEY) !== null
}

/**
 * Update visibility for a specific section
 */
export function updateSectionVisibility(
  preferences: DashboardPreferences,
  sectionId: DashboardSectionId,
  visible: boolean,
): DashboardPreferences {
  return {
    ...preferences,
    sections: preferences.sections.map((section) =>
      section.id === sectionId ? { ...section, visible } : section,
    ),
  }
}

/**
 * Update collapsed state for a specific section
 */
export function updateSectionCollapsed(
  preferences: DashboardPreferences,
  sectionId: DashboardSectionId,
  collapsed: boolean,
): DashboardPreferences {
  return {
    ...preferences,
    sections: preferences.sections.map((section) =>
      section.id === sectionId ? { ...section, collapsed } : section,
    ),
  }
}

/**
 * Update order for sections (for drag-and-drop reordering)
 */
export function updateSectionOrder(
  preferences: DashboardPreferences,
  sectionIds: DashboardSectionId[],
): DashboardPreferences {
  const updatedSections = sectionIds.map((id, index) => {
    const existingSection = preferences.sections.find((s) => s.id === id)
    if (!existingSection) {
      // Fallback to default for missing sections
      const defaultSection = DEFAULT_SECTION_PREFERENCES.find((s) => s.id === id)
      return defaultSection ? { ...defaultSection, order: index } : null
    }
    return { ...existingSection, order: index }
  })

  // Filter out null values (should not happen in practice)
  const validSections = updatedSections.filter(
    (section): section is SectionPreference => section !== null,
  )

  return {
    ...preferences,
    sections: validSections.sort((a, b) => a.order - b.order),
  }
}

/**
 * Get visible sections sorted by order
 */
export function getVisibleSections(preferences: DashboardPreferences): SectionPreference[] {
  return preferences.sections.filter((section) => section.visible).sort((a, b) => a.order - b.order)
}

/**
 * Reset preferences to defaults
 */
export function resetToDefaults(): DashboardPreferences {
  return getDefaultPreferences()
}

/**
 * Check whether a dashboard section is visible
 */
export function isSectionVisible(preferences: DashboardPreferences, sectionId: DashboardSectionId): boolean {
  const section = preferences.sections.find((s) => s.id === sectionId)
  return section ? section.visible : true
}

/**
 * Hide an individual collapsible card
 */
export function hideCardPreference(
  preferences: DashboardPreferences,
  id: string,
  title: string,
): DashboardPreferences {
  const existing = preferences.hiddenCards ?? []
  if (existing.some((card) => card.id === id)) {
    return preferences
  }

  return {
    ...preferences,
    hiddenCards: [...existing, { id, title }],
  }
}

/**
 * Show an individually hidden collapsible card again
 */
export function showCardPreference(preferences: DashboardPreferences, id: string): DashboardPreferences {
  const existing = preferences.hiddenCards ?? []
  if (!existing.some((card) => card.id === id)) {
    return preferences
  }

  return {
    ...preferences,
    hiddenCards: existing.filter((card) => card.id !== id),
  }
}

/**
 * Make all dashboard sections and hidden cards visible
 */
export function showAllSectionsAndCards(preferences: DashboardPreferences): DashboardPreferences {
  return {
    ...preferences,
    sections: preferences.sections.map((section) => ({ ...section, visible: true })),
    hiddenCards: [],
  }
}

/**
 * Apply minimalist preset: keep only core sections visible
 */
export function applyMinimalistPreset(preferences: DashboardPreferences): DashboardPreferences {
  const preservedStickyCards = (preferences.hiddenCards ?? []).filter((card) =>
    INDEPENDENT_STICKY_CARD_IDS.has(card.id),
  )
  return {
    ...preferences,
    sections: preferences.sections.map((section) => ({
      ...section,
      visible: MINIMALIST_VISIBLE_SECTIONS.has(section.id),
    })),
    hiddenCards: [...MINIMALIST_HIDDEN_CARDS.map((card) => ({ ...card })), ...preservedStickyCards],
  }
}
