import { Input } from '../../../components/ui/input'
import { Label } from '../../../components/ui/label'

export type FollowUpFinancingFormState = {
  principal: number
  interestRatePercent: number
  termYears: number
  zinsbindungYears: number
  followUpInterestRatePercent: number
}

interface FollowUpFinancingFormProps {
  state: FollowUpFinancingFormState
  ids: Record<string, string>
  onChange: <K extends keyof FollowUpFinancingFormState>(key: K, value: number) => void
}

function parseNumberInput(value: string): number {
  const parsed = parseFloat(value)
  return Number.isNaN(parsed) ? 0 : parsed
}

interface NumericFieldProps {
  id: string
  label: string
  value: number
  min: number
  max?: number
  step: number
  hint?: string
  disabled?: boolean
  onChange: (value: number) => void
}

function NumericField({ id, label, value, min, max, step, hint, disabled, onChange }: NumericFieldProps) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type="number"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={e => onChange(parseNumberInput(e.target.value))}
      />
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  )
}

function BaseLoanFields({ state, ids, onChange }: FollowUpFinancingFormProps) {
  return (
    <>
      <NumericField id={ids.principal} label="Darlehensbetrag (€)" value={state.principal} min={1000} step={10000} onChange={v => onChange('principal', v)} />
      <NumericField id={ids.interestRate} label="Sollzinssatz (%)" value={state.interestRatePercent} min={0} max={15} step={0.1} onChange={v => onChange('interestRatePercent', v)} />
      <NumericField id={ids.termYears} label="Gesamtlaufzeit (Jahre)" value={state.termYears} min={1} max={50} step={1} onChange={v => onChange('termYears', v)} />
    </>
  )
}

export function FollowUpFinancingForm({ state, ids, onChange }: FollowUpFinancingFormProps) {
  const followUpDisabled = state.zinsbindungYears <= 0 || state.zinsbindungYears >= state.termYears

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      <BaseLoanFields state={state} ids={ids} onChange={onChange} />
      <NumericField
        id={ids.zinsbindungYears}
        label="Zinsbindung (Jahre)"
        value={state.zinsbindungYears}
        min={0}
        max={Math.max(0, state.termYears - 1)}
        step={1}
        hint="0 = ein Zinssatz für die gesamte Laufzeit"
        onChange={v => onChange('zinsbindungYears', v)}
      />
      <NumericField
        id={ids.followUpInterestRate}
        label="Anschlusszinssatz (%)"
        value={state.followUpInterestRatePercent}
        min={0}
        max={15}
        step={0.1}
        hint="Zinssatz nach Ende der Zinsbindung"
        disabled={followUpDisabled}
        onChange={v => onChange('followUpInterestRatePercent', v)}
      />
    </div>
  )
}
