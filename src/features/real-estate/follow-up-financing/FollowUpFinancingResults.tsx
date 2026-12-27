import type { FollowUpFinancingResult } from '@domain/credit-calculation'
import { formatCurrency } from '../../../utils/currency'

interface FollowUpFinancingResultsProps {
  result: FollowUpFinancingResult
  zinsbindungYears: number
  followUpInterestRatePercent: number
}

function getDifferenceLabel(diff: number): string {
  if (Math.abs(diff) < 0.01) {
    return 'Unverändert'
  }
  const sign = diff > 0 ? '+' : ''
  return `${sign}${formatCurrency(diff)} / Monat`
}

export function FollowUpFinancingResults({
  result,
  zinsbindungYears,
  followUpInterestRatePercent,
}: FollowUpFinancingResultsProps) {
  const paymentDiff = result.followUpMonthlyPayment - result.initialMonthlyPayment

  return (
    <div className="space-y-4 pt-4 border-t">
      <h3 className="text-sm font-semibold">Ergebnis der Anschlussfinanzierung</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-3 rounded-lg bg-muted/50 space-y-1">
          <p className="text-xs text-muted-foreground">Monatliche Rate (Zinsbindung)</p>
          <p className="text-lg font-bold">{formatCurrency(result.initialMonthlyPayment)}</p>
        </div>

        <div className="p-3 rounded-lg bg-muted/50 space-y-1">
          <p className="text-xs text-muted-foreground">
            {result.hasFollowUpPeriod ? `Restschuld nach ${zinsbindungYears} Jahren` : 'Restschuld nach Zinsbindung'}
          </p>
          <p className="text-lg font-bold">{formatCurrency(result.remainingDebtAtEndOfZinsbindung)}</p>
        </div>

        <div className="p-3 rounded-lg bg-muted/50 space-y-1">
          <p className="text-xs text-muted-foreground">
            Neue Rate ({followUpInterestRatePercent.toFixed(1)} % / {result.remainingTermYears} J.)
          </p>
          <p className="text-lg font-bold">{formatCurrency(result.followUpMonthlyPayment)}</p>
          {result.hasFollowUpPeriod && (
            <p className="text-xs text-muted-foreground">{getDifferenceLabel(paymentDiff)}</p>
          )}
        </div>

        <div className="p-3 rounded-lg bg-muted/50 space-y-1">
          <p className="text-xs text-muted-foreground">Gesamtzinsen über Laufzeit</p>
          <p className="text-lg font-bold">{formatCurrency(result.totalInterest)}</p>
        </div>
      </div>
    </div>
  )
}
