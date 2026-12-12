import { useMemo } from 'react'
import { Lightbulb } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '~/components/ui/card'
import { formatCurrency } from '~/utils/currency'
import { getTaxSuggestions, type TaxSuggestionInput } from '~/utils/tax-suggestions'

export function TaxSuggestionsCard(props: TaxSuggestionInput) {
  const { totalFreibetrag, accounts, steuerlast, teilfreistellungsquote } = props
  const suggestions = useMemo(
    () => getTaxSuggestions({ totalFreibetrag, accounts, steuerlast, teilfreistellungsquote }),
    [totalFreibetrag, accounts, steuerlast, teilfreistellungsquote],
  )
  const total = suggestions.reduce((sum, s) => sum + s.estimatedSaving, 0)

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Lightbulb className="h-5 w-5" />
          Steueroptimierungsvorschläge
        </CardTitle>
        <CardDescription>
          Regelbasierte Vorschläge aus Ihrer aktuellen Konfiguration. Die Ersparnis ist eine Schätzung pro Jahr.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {suggestions.length === 0 ? (
          <p className="text-sm text-muted-foreground">Keine Optimierungsvorschläge für die aktuelle Konfiguration.</p>
        ) : (
          <>
            <ul className="space-y-3">
              {suggestions.map(s => (
                <li key={s.id} className="border rounded-lg p-3">
                  <div className="flex justify-between gap-2">
                    <h4 className="font-medium text-sm">{s.title}</h4>
                    <span className="text-sm font-medium text-green-700">{formatCurrency(s.estimatedSaving)}</span>
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">{s.action}</p>
                </li>
              ))}
            </ul>
            <p className="text-sm font-medium">Geschätzte Ersparnis gesamt: {formatCurrency(total)} pro Jahr</p>
          </>
        )}
      </CardContent>
    </Card>
  )
}
