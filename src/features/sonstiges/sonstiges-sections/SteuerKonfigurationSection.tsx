import { lazy } from 'react'
import { CollapsibleCategory } from './CollapsibleCategory'
import { ConfigurationSection } from './ConfigurationSection'

// Lazy load tax tools section (core tax configuration + cross-feature tools)
const TaxToolsSection = lazy(() =>
  import('~/features/shell/TaxToolsSection').then(m => ({ default: m.TaxToolsSection })),
)

interface SteuerKonfigurationSectionProps {
  planningMode?: 'individual' | 'couple'
}

/**
 * Steuer-Konfiguration Section - Tax configuration category
 * Groups together all tax-related configuration tools
 * Includes: Tax settings, Freistellungsauftrag optimization, multi-year loss planning,
 * portfolio Teilfreistellung calculator, and 20+ additional tax tools
 */
export function SteuerKonfigurationSection({ planningMode = 'individual' }: SteuerKonfigurationSectionProps) {
  return (
    <CollapsibleCategory title="Steuer-Konfiguration" icon="💰" defaultOpen={false} nestingLevel={0} hideable={false}>
      {/* TaxToolsSection composes TaxConfiguration and cross-feature tax tools */}
      <ConfigurationSection Component={TaxToolsSection} componentProps={{ planningMode }} />
    </CollapsibleCategory>
  )
}
