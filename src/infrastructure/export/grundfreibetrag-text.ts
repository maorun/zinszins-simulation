import type { SimulationStoreState } from '~/state'
import { formatCurrency } from '~/utils/currency'
import { getGrundfreibetragForPlanningMode } from '@domain/steuer'
import { LATEST_TAX_YEAR } from '@domain/tax-years'

type GrundfreibetragExportContext = Pick<
  SimulationStoreState,
  'grundfreibetragBetrag' | 'grundfreibetragManuell' | 'planningMode'
>

/**
 * Text of the Grundfreibetrag for the exports.
 * The official mode names the mode, because the engine uses a different value for each year.
 */
export function describeGrundfreibetrag(context: GrundfreibetragExportContext): string {
  if (context.grundfreibetragManuell) {
    return `${formatCurrency(context.grundfreibetragBetrag)} (manueller Wert)`
  }
  const current = formatCurrency(getGrundfreibetragForPlanningMode(context.planningMode))
  return `Offizieller Wert je Steuerjahr (${LATEST_TAX_YEAR}: ${current})`
}
