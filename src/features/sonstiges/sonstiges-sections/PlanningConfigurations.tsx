import { lazy } from 'react'
import { CollapsibleCategory } from './CollapsibleCategory'
import { ConfigurationSection } from './ConfigurationSection'

// Lazy load planning and lifestyle configuration components
const GlobalPlanningConfiguration = lazy(() =>
  import('../../planning/GlobalPlanningConfiguration').then(m => ({ default: m.GlobalPlanningConfiguration })),
)
const FinancialGoalsConfiguration = lazy(() => import('../../goals/FinancialGoalsConfiguration'))
const EmergencyFundConfiguration = lazy(() => import('../../planning/EmergencyFundConfiguration'))
const AlimonyConfiguration = lazy(() => import('../AlimonyConfiguration'))
const GiftTaxPlanningConfiguration = lazy(() => import('../GiftTaxPlanningConfiguration'))
const GenerationalWealthTransferConfiguration = lazy(() => import('../GenerationalWealthTransferConfiguration'))
const SabbaticalPlannerCard = lazy(() =>
  import('../../planning/SabbaticalPlannerCard').then(m => ({ default: m.SabbaticalPlannerCard })),
)

interface PlanningConfigurationsProps {
  startOfIndependence: number
}

/**
 * Planning and Lifestyle Configuration Sections
 * Groups together financial planning, goals, emergency fund, and tax planning components
 */
export function PlanningConfigurations({ startOfIndependence }: PlanningConfigurationsProps) {
  return (
    <CollapsibleCategory
      title="Finanzplanung & Lebenssituationen"
      icon="💼"
      defaultOpen={false}
      nestingLevel={0}
      hideable={false}
    >
      <ConfigurationSection
        Component={GlobalPlanningConfiguration}
        hideId="global-planning-card"
        hideTitle="Globale Planung"
        componentProps={{ startOfIndependence }}
      />

      <ConfigurationSection
        Component={FinancialGoalsConfiguration}
        hideId="financial-goals-card"
        hideTitle="Finanzziele"
      />

      <ConfigurationSection
        Component={EmergencyFundConfiguration}
        hideId="emergency-fund-card"
        hideTitle="Liquiditätsreserve / Notfallfonds"
      />

      <ConfigurationSection
        Component={AlimonyConfiguration}
        hideId="alimony-card"
        hideTitle="Unterhaltszahlungen"
      />

      <ConfigurationSection
        Component={GiftTaxPlanningConfiguration}
        hideId="gift-tax-card"
        hideTitle="Schenkungssteuer-Planung"
      />

      <ConfigurationSection
        Component={GenerationalWealthTransferConfiguration}
        hideId="generational-wealth-card"
        hideTitle="Generationenübergreifende Vermögensplanung"
      />

      <ConfigurationSection
        Component={SabbaticalPlannerCard}
        hideId="sabbatical-planner-card"
        hideTitle="Sabbatical- & Auszeit-Planer"
      />
    </CollapsibleCategory>
  )
}
