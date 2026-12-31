import { createContext, useContext } from 'react'

export const HideableSectionContext = createContext(false)

/**
 * Returns true when rendered inside a HideableSection wrapper so nested
 * CollapsibleCard components can suppress duplicate hide buttons.
 */
export function useIsInsideHideableSection(): boolean {
  return useContext(HideableSectionContext)
}
