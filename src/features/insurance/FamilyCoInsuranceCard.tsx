import { useMemo, useState } from 'react'
import { AlertTriangle, CheckCircle2, Info, ShieldCheck } from 'lucide-react'
import {
  CollapsibleCard,
  CollapsibleCardContent,
  CollapsibleCardHeader,
} from '../../components/ui/collapsible-card'
import { Input } from '../../components/ui/input'
import { Label } from '../../components/ui/label'
import {
  checkFamilyCoInsuranceLimit,
  getDefaultFamilyCoInsuranceInput,
  type FamilyCoInsuranceInput,
  type FamilyCoInsuranceResult,
} from '@domain/health-care-insurance/family-coinsurance'
import { formatCurrency } from '../../utils/currency'
import { useFormId } from '../../utils/unique-id'

interface NumberFieldProps {
  id: string
  label: string
  value: number
  min?: number
  step?: number
  onChange: (value: number) => void
}

function NumberField({ id, label, value, min = 0, step = 100, onChange }: NumberFieldProps) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type="number"
        min={min}
        step={step}
        value={value}
        onChange={e => onChange(parseFloat(e.target.value) || 0)}
      />
    </div>
  )
}

function InfoBanner() {
  return (
    <div className="text-sm text-muted-foreground bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-lg p-3">
      <div className="flex gap-2 items-start">
        <Info className="h-4 w-4 text-blue-600 dark:text-blue-400 mt-0.5 shrink-0" />
        <p className="text-xs text-blue-900 dark:text-blue-100">
          Prüft nach § 10 SGB V, ob das monatliche Gesamteinkommen (Kapitalerträge nach Sparer-Pauschbetrag,
          Mieteinkünfte, sonstige Einkünfte und Minijob) innerhalb der Einkommensgrenze für die kostenfreie
          GKV-Familienversicherung liegt.
        </p>
      </div>
    </div>
  )
}

interface InputsProps {
  input: FamilyCoInsuranceInput
  onUpdate: (patch: Partial<FamilyCoInsuranceInput>) => void
}

function YearAndOverrideFields({ input, onUpdate }: InputsProps) {
  const yearId = useFormId('family-coinsurance', 'year')
  const overrideId = useFormId('family-coinsurance', 'limit-override')

  return (
    <>
      <div className="space-y-1.5">
        <Label htmlFor={yearId}>Bezugsjahr</Label>
        <select
          id={yearId}
          value={input.year}
          onChange={e => onUpdate({ year: Number(e.target.value) })}
          className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
        >
          <option value={2024}>2024 (505 € / 538 € Minijob)</option>
          <option value={2025}>2025 (535 € / 556 € Minijob)</option>
          <option value={2026}>2026 (565 € / 603 € Minijob)</option>
        </select>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={overrideId}>Individuelles Monatslimit (€, optional)</Label>
        <Input
          id={overrideId}
          type="number"
          min={0}
          step={5}
          placeholder="Gesetzliches Limit"
          value={input.monthlyLimitOverride ?? ''}
          onChange={e => {
            const raw = e.target.value
            onUpdate({ monthlyLimitOverride: raw === '' ? undefined : parseFloat(raw) || 0 })
          }}
        />
      </div>
    </>
  )
}

function IncomeFields({ input, onUpdate }: InputsProps) {
  const capitalId = useFormId('family-coinsurance', 'capital-gains')
  const pauschbetragId = useFormId('family-coinsurance', 'sparer-pauschbetrag')
  const rentalId = useFormId('family-coinsurance', 'rental-income')
  const otherId = useFormId('family-coinsurance', 'other-income')
  const minijobId = useFormId('family-coinsurance', 'minijob-income')

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      <YearAndOverrideFields input={input} onUpdate={onUpdate} />
      <NumberField
        id={capitalId}
        label="Jährliche Kapitalerträge (brutto, €)"
        value={input.annualGrossCapitalGains}
        step={500}
        onChange={annualGrossCapitalGains => onUpdate({ annualGrossCapitalGains })}
      />
      <NumberField
        id={pauschbetragId}
        label="Sparer-Pauschbetrag (€/Jahr)"
        value={input.sparerPauschbetrag ?? 1000}
        step={100}
        onChange={sparerPauschbetrag => onUpdate({ sparerPauschbetrag })}
      />
      <NumberField
        id={rentalId}
        label="Jährliche Mieteinkünfte (€)"
        value={input.annualRentalIncome}
        step={500}
        onChange={annualRentalIncome => onUpdate({ annualRentalIncome })}
      />
      <NumberField
        id={otherId}
        label="Sonstige jährliche Einkünfte (€)"
        value={input.annualOtherIncome}
        step={500}
        onChange={annualOtherIncome => onUpdate({ annualOtherIncome })}
      />
      <NumberField
        id={minijobId}
        label="Monatliches Minijob-Einkommen (€)"
        value={input.minijobMonthlyIncome ?? 0}
        step={50}
        onChange={minijobMonthlyIncome => onUpdate({ minijobMonthlyIncome })}
      />
    </div>
  )
}

function StatusBanner({ result }: { result: FamilyCoInsuranceResult }) {
  if (result.withinLimit) {
    return (
      <div
        role="status"
        data-testid="family-coinsurance-status"
        className="flex items-start gap-2 rounded-md border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 p-3 text-xs text-emerald-900 dark:text-emerald-200"
      >
        <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold">Familienversicherung möglich (Grenze eingehalten)</p>
          <p className="mt-0.5">
            Verbleibender Puffer: {formatCurrency(result.monthlyMarginOrExcess)} / Monat (
            {formatCurrency(result.annualMarginOrExcess)} / Jahr).
          </p>
        </div>
      </div>
    )
  }

  return (
    <div
      role="alert"
      data-testid="family-coinsurance-warning"
      className="flex items-start gap-2 rounded-md border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/30 p-3 text-xs text-red-900 dark:text-red-200"
    >
      <AlertTriangle className="h-4 w-4 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
      <div>
        <p className="font-semibold">Warnung: Einkommensgrenze überschritten – eigene GKV-Beiträge erforderlich</p>
        <p className="mt-0.5">
          Überschreitung: {formatCurrency(Math.abs(result.monthlyMarginOrExcess))} / Monat (
          {formatCurrency(Math.abs(result.annualMarginOrExcess))} / Jahr).
        </p>
      </div>
    </div>
  )
}

interface MetricCardProps {
  label: string
  value: string
  highlight?: 'positive' | 'negative' | 'neutral'
}

function MetricCard({ label, value, highlight = 'neutral' }: MetricCardProps) {
  const colorClass =
    highlight === 'negative'
      ? 'text-red-700 dark:text-red-400'
      : highlight === 'positive'
        ? 'text-emerald-700 dark:text-emerald-400'
        : 'text-foreground'

  return (
    <div className="rounded-lg border bg-card p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={`text-base font-semibold mt-1 ${colorClass}`}>{value}</p>
    </div>
  )
}

function ResultSummary({ result }: { result: FamilyCoInsuranceResult }) {
  const marginHighlight = result.withinLimit ? 'positive' : 'negative'
  const limitSuffix = result.isMinijobActive ? ' (Minijob-Grenze)' : ''

  return (
    <div className="space-y-3 pt-2 border-t" data-testid="family-coinsurance-summary">
      <h4 className="text-sm font-semibold">Ergebnis der Grenzprüfung (§ 10 SGB V)</h4>
      <StatusBanner result={result} />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <MetricCard
          label="Relevantes Monatseinkommen"
          value={formatCurrency(result.monthlyRelevantIncome)}
          highlight={marginHighlight}
        />
        <MetricCard label={`Monatsgrenze${limitSuffix}`} value={formatCurrency(result.monthlyLimit)} />
        <MetricCard label="Steuerpfl. Kapitalerträge / Jahr" value={formatCurrency(result.taxableCapitalGains)} />
        <MetricCard
          label={result.withinLimit ? 'Puffer (Monat / Jahr)' : 'Überschreitung (Monat / Jahr)'}
          value={`${formatCurrency(Math.abs(result.monthlyMarginOrExcess))} / ${formatCurrency(Math.abs(result.annualMarginOrExcess))}`}
          highlight={marginHighlight}
        />
      </div>
    </div>
  )
}

export function FamilyCoInsuranceCard() {
  const [input, setInput] = useState<FamilyCoInsuranceInput>(() => getDefaultFamilyCoInsuranceInput())
  const result = useMemo(() => checkFamilyCoInsuranceLimit(input), [input])

  const handleUpdate = (patch: Partial<FamilyCoInsuranceInput>) => {
    setInput(prev => ({ ...prev, ...patch }))
  }

  return (
    <CollapsibleCard
      navigationId="family-coinsurance-checker"
      navigationTitle="Familienversicherung-Grenzprüfer (§ 10 SGB V)"
      hideId="family-coinsurance-checker"
      hideTitle="Familienversicherung-Grenzprüfer (§ 10 SGB V)"
    >
      <CollapsibleCardHeader>
        <span className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4" />
          Familienversicherung-Grenzprüfer (§ 10 SGB V)
        </span>
      </CollapsibleCardHeader>
      <CollapsibleCardContent>
        <InfoBanner />
        <IncomeFields input={input} onUpdate={handleUpdate} />
        <ResultSummary result={result} />
      </CollapsibleCardContent>
    </CollapsibleCard>
  )
}
