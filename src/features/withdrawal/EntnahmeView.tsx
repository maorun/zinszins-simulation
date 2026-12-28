import { HideableSection } from '../../components/ui/hideable-section'
import WithdrawalPlan from './WithdrawalPlan'

/**
 * Entnahme View - All withdrawal-related functionality
 * Includes intelligent withdrawal strategies and simulations
 */
export function EntnahmeView() {
  return (
    <div className="space-y-4">
      <HideableSection id="withdrawal-planning-section" title="Entnahmeplanung" sectionId="withdrawal-planning">
        <WithdrawalPlan />
      </HideableSection>
    </div>
  )
}
