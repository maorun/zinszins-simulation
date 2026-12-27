import { useMemo, useState } from 'react'
import { Calculator } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card'
import { Switch } from '../../components/ui/switch'
import { calculateFollowUpFinancing } from '@domain/credit-calculation'
import { generateFormId } from '../../utils/unique-id'
import {
  FollowUpFinancingForm,
  type FollowUpFinancingFormState,
} from './follow-up-financing/FollowUpFinancingForm'
import { FollowUpFinancingResults } from './follow-up-financing/FollowUpFinancingResults'

const DEFAULT_FORM_STATE: FollowUpFinancingFormState = {
  principal: 300000,
  interestRatePercent: 3.5,
  termYears: 30,
  zinsbindungYears: 10,
  followUpInterestRatePercent: 4.0,
}

function useFollowUpFinancingIds() {
  return useMemo(
    () => ({
      enabled: generateFormId('follow-up-financing', 'enabled'),
      principal: generateFormId('follow-up-financing', 'principal'),
      interestRate: generateFormId('follow-up-financing', 'interest-rate'),
      termYears: generateFormId('follow-up-financing', 'term-years'),
      zinsbindungYears: generateFormId('follow-up-financing', 'zinsbindung-years'),
      followUpInterestRate: generateFormId('follow-up-financing', 'follow-up-interest-rate'),
    }),
    [],
  )
}

/**
 * Follow-up financing (Anschlussfinanzierung) calculator for German mortgages
 * after the fixed-rate period (Zinsbindung) ends.
 */
export function FollowUpFinancingCalculator() {
  const [enabled, setEnabled] = useState(false)
  const [state, setState] = useState<FollowUpFinancingFormState>(DEFAULT_FORM_STATE)
  const ids = useFollowUpFinancingIds()

  const result = useMemo(() => {
    if (!enabled || state.principal <= 0 || state.termYears <= 0) return null
    const zinsbindung = state.zinsbindungYears > 0 ? state.zinsbindungYears : undefined
    const followUpRate = zinsbindung !== undefined ? state.followUpInterestRatePercent / 100 : undefined
    return calculateFollowUpFinancing(
      state.principal,
      state.interestRatePercent / 100,
      state.termYears,
      zinsbindung,
      followUpRate,
    )
  }, [enabled, state])

  const handleFieldChange = <K extends keyof FollowUpFinancingFormState>(key: K, value: number) => {
    setState(prev => ({ ...prev, [key]: value }))
  }

  return (
    <Card className="mb-3 sm:mb-4">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Calculator className="h-5 w-5 text-blue-600" />
            <CardTitle>Anschlussfinanzierung (Zinsbindung)</CardTitle>
          </div>
          <Switch id={ids.enabled} checked={enabled} onCheckedChange={setEnabled} />
        </div>
        <CardDescription>
          Restschuld nach Ende der Zinsbindung und neue monatliche Rate für die Anschlussfinanzierung berechnen
        </CardDescription>
      </CardHeader>

      {enabled && (
        <CardContent className="space-y-6">
          <FollowUpFinancingForm state={state} ids={ids} onChange={handleFieldChange} />
          {result && (
            <FollowUpFinancingResults
              result={result}
              zinsbindungYears={state.zinsbindungYears}
              followUpInterestRatePercent={state.followUpInterestRatePercent}
            />
          )}
        </CardContent>
      )}
    </Card>
  )
}
