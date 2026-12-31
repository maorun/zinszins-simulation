import { lazy } from 'react'
import { CollapsibleCategory } from '../sonstiges/sonstiges-sections/CollapsibleCategory'
import { ConfigurationSection } from '../sonstiges/sonstiges-sections/ConfigurationSection'

// Lazy load real estate configuration components
const EigenheimVsMieteComparison = lazy(() =>
  import('./EigenheimVsMieteComparison').then(m => ({ default: m.EigenheimVsMieteComparison })),
)
const ImmobilienLeverageComparison = lazy(() =>
  import('./ImmobilienLeverageComparison').then(m => ({ default: m.ImmobilienLeverageComparison })),
)
const ImmobilienTeilverkauf = lazy(() =>
  import('./teilverkauf/ImmobilienTeilverkauf').then(m => ({ default: m.ImmobilienTeilverkauf })),
)
const FollowUpFinancingCalculator = lazy(() =>
  import('./FollowUpFinancingCalculator').then(m => ({ default: m.FollowUpFinancingCalculator })),
)
const SondertilgungVsEtfCard = lazy(() =>
  import('./SondertilgungVsEtfCard').then(m => ({ default: m.SondertilgungVsEtfCard })),
)
const BausparComparisonCard = lazy(() =>
  import('./BausparComparisonCard').then(m => ({ default: m.BausparComparisonCard })),
)
const ImmobilienSpeculationCard = lazy(() =>
  import('./ImmobilienSpeculationCard').then(m => ({ default: m.ImmobilienSpeculationCard })),
)
const FamilienheimExemptionCard = lazy(() =>
  import('./FamilienheimExemptionCard').then(m => ({ default: m.FamilienheimExemptionCard })),
)

/**
 * Real Estate Configuration Sections
 * Groups together home ownership vs. renting comparison, leverage analysis, partial sale, and follow-up financing
 */
export function RealEstateConfigurations() {
  return (
    <CollapsibleCategory title="Immobilien-Analysen" icon="🏠" defaultOpen={false} nestingLevel={0} hideable={false}>
      <ConfigurationSection
        Component={EigenheimVsMieteComparison}
        hideId="eigenheim-vs-miete"
        hideTitle="Eigenheim vs. Miete Vergleich"
      />

      <ConfigurationSection
        Component={ImmobilienLeverageComparison}
        hideId="immobilien-leverage"
        hideTitle="Immobilien-Leverage-Analyse"
      />

      <ConfigurationSection
        Component={ImmobilienTeilverkauf}
        hideId="immobilien-teilverkauf"
        hideTitle="Immobilien-Teilverkauf"
      />

      <ConfigurationSection
        Component={FollowUpFinancingCalculator}
        hideId="follow-up-financing"
        hideTitle="Anschlussfinanzierung"
      />

      <ConfigurationSection
        Component={SondertilgungVsEtfCard}
        hideId="sondertilgung-vs-etf"
        hideTitle="Sondertilgung vs. ETF"
      />

      <ConfigurationSection
        Component={BausparComparisonCard}
        hideId="bauspar-comparison"
        hideTitle="Bausparvertrag vs. ETF"
      />

      <ConfigurationSection
        Component={ImmobilienSpeculationCard}
        hideId="immobilien-speculation"
        hideTitle="10-Jahres-Spekulationsfrist (§ 23 EStG)"
      />

      <ConfigurationSection
        Component={FamilienheimExemptionCard}
        hideId="immobilien-familienheim"
        hideTitle="Familienheim-Steuerbefreiung (§ 13 ErbStG)"
      />
    </CollapsibleCategory>
  )
}
