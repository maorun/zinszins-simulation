import { createContext, useContext } from 'react'
import type { ResolvedTheme, ThemePreference } from '~/infrastructure/storage/theme-storage'

export interface ThemeContextValue {
  theme: ThemePreference
  resolvedTheme: ResolvedTheme
  setTheme: (theme: ThemePreference) => void
  toggleTheme: () => void
}

export const ThemeContext = createContext<ThemeContextValue | undefined>(undefined)

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext)
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider')
  }
  return context
}

export function useOptionalTheme(): ThemeContextValue | undefined {
  return useContext(ThemeContext)
}
