import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card'
import { Input } from '../../components/ui/input'
import { Label } from '../../components/ui/label'
import { useNestingLevel } from '../../lib/nesting-utils'
import { formatCurrency } from '../../utils/currency'
import { useFormId } from '../../utils/unique-id'
import { calculateFolgerenteBesteuerungsanteil } from '@domain/survivor-pension'
import { calculateSurvivorPensionForYear, type SurvivorPensionConfig } from '@domain/other-income'

interface SurvivorPensionCardProps {
  /** Survivor pension configuration of the income source */
  config: SurvivorPensionConfig
  /** First year of the survivor pension (start year of the income source) */
  startYear: number
  /** Yearly adjustment in % (grows the Rentenwert after the last known year) */
  inflationRate: number
  onChange: (config: SurvivorPensionConfig) => void
}

const MIN_YEAR = 1950
const MAX_YEAR = 2100
const MAX_CHILDREN = 10

function SummaryRow({ label, value, testId }: { label: string; value: string; testId: string }) {
  return (
    <div className="flex justify-between gap-4 text-sm">
      <span className="text-gray-700">{label}</span>
      <span className="font-medium" data-testid={testId}>
        {value}
      </span>
    </div>
  )
}

interface DraftNumberFieldProps {
  id: string
  label: string
  value: number
  min: number
  max?: number
  step: number
  integer?: boolean
  hint?: string
  onCommit: (value: number) => void
}

function isValidNumber(value: number, props: Pick<DraftNumberFieldProps, 'min' | 'max' | 'integer'>): boolean {
  if (!Number.isFinite(value) || value < props.min) return false
  if (props.max !== undefined && value > props.max) return false
  return !props.integer || Number.isInteger(value)
}

/** Number input that keeps partial keystrokes (for example "20") until the value is valid */
function DraftNumberField({ id, label, value, hint, onCommit, ...limits }: DraftNumberFieldProps) {
  const [draft, setDraft] = useState<string | null>(null)

  const handleChange = (text: string) => {
    setDraft(text)
    const parsed = Number(text)
    if (text === '' || !isValidNumber(parsed, limits)) return
    onCommit(parsed)
  }

  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type="number"
        value={draft ?? value}
        onChange={e => handleChange(e.target.value)}
        onBlur={() => setDraft(null)}
        min={limits.min}
        max={limits.max}
        step={limits.step}
      />
      {hint && <p className="text-xs text-gray-600">{hint}</p>}
    </div>
  )
}

function PartnerPensionFields({ config, onChange }: Pick<SurvivorPensionCardProps, 'config' | 'onChange'>) {
  const partnerPensionId = useFormId('survivor-pension', 'partner-pension')
  const partnerStartYearId = useFormId('survivor-pension', 'partner-start-year')

  return (
    <>
      <DraftNumberField
        id={partnerPensionId}
        label="Bruttorente des Partners (€/Monat)"
        value={config.partnerMonthlyPension}
        min={0}
        step={50}
        onCommit={partnerMonthlyPension => onChange({ ...config, partnerMonthlyPension })}
      />
      <DraftNumberField
        id={partnerStartYearId}
        label="Jahr des ersten Rentenbezugs des Partners"
        value={config.partnerPensionStartYear}
        min={MIN_YEAR}
        max={MAX_YEAR}
        step={1}
        integer
        hint="Dieses Jahr legt den Besteuerungsanteil der Folgerente fest (§ 22 EStG)."
        onCommit={partnerPensionStartYear => onChange({ ...config, partnerPensionStartYear })}
      />
    </>
  )
}

function OwnIncomeFields({ config, onChange }: Pick<SurvivorPensionCardProps, 'config' | 'onChange'>) {
  const ownIncomeId = useFormId('survivor-pension', 'own-income')
  const childrenId = useFormId('survivor-pension', 'children')

  return (
    <>
      <DraftNumberField
        id={ownIncomeId}
        label="Eigenes Nettoeinkommen (€/Monat)"
        value={config.ownNetMonthlyIncome}
        min={0}
        step={50}
        hint="Netto nach Steuern und Sozialabgaben, ohne die Witwenrente selbst."
        onCommit={ownNetMonthlyIncome => onChange({ ...config, ownNetMonthlyIncome })}
      />
      <DraftNumberField
        id={childrenId}
        label="Anzahl Kinder (Kinderzuschlag zum Freibetrag)"
        value={config.numberOfChildren}
        min={0}
        max={MAX_CHILDREN}
        step={1}
        integer
        onCommit={numberOfChildren => onChange({ ...config, numberOfChildren })}
      />
    </>
  )
}

function SurvivorPensionSummary({ config, startYear, inflationRate }: Omit<SurvivorPensionCardProps, 'onChange'>) {
  const result = calculateSurvivorPensionForYear({ config, startYear, inflationRate }, startYear)
  const besteuerungsanteil = calculateFolgerenteBesteuerungsanteil(config.partnerPensionStartYear, startYear)

  return (
    <div className="space-y-2 rounded-lg border bg-gray-50 p-3">
      <SummaryRow
        label="55 % der Rente des Partners"
        value={formatCurrency(result.grossBeforeOffsetMonthly)}
        testId="survivor-pension-before-offset"
      />
      <SummaryRow
        label="Freibetrag nach § 97 SGB VI (€/Monat)"
        value={formatCurrency(result.freibetragMonthly)}
        testId="survivor-pension-freibetrag"
      />
      <SummaryRow
        label="Anrechnung (40 % des Einkommens über dem Freibetrag)"
        value={formatCurrency(result.offsetMonthly)}
        testId="survivor-pension-offset"
      />
      <SummaryRow
        label="Witwenrente nach Einkommensanrechnung (€/Monat)"
        value={formatCurrency(result.survivorPensionMonthly)}
        testId="survivor-pension-monthly"
      />
      <SummaryRow
        label="Besteuerungsanteil der Folgerente"
        value={`${besteuerungsanteil.toLocaleString('de-DE', { maximumFractionDigits: 1 })} %`}
        testId="survivor-pension-besteuerungsanteil"
      />
    </div>
  )
}

export function SurvivorPensionCard({ config, startYear, inflationRate, onChange }: SurvivorPensionCardProps) {
  const nestingLevel = useNestingLevel()

  return (
    <Card nestingLevel={nestingLevel}>
      <CardHeader>
        <CardTitle className="text-base">Hinterbliebenenrente (Witwenrente)</CardTitle>
        <CardDescription>
          Große Witwenrente nach § 46 SGB VI: 55 % der Rente des Partners. Eigenes Nettoeinkommen über dem Freibetrag
          mindert sie um 40 % (§ 97 SGB VI).
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <PartnerPensionFields config={config} onChange={onChange} />
        <OwnIncomeFields config={config} onChange={onChange} />
        <SurvivorPensionSummary config={config} startYear={startYear} inflationRate={inflationRate} />
        <p className="text-xs text-gray-600">
          Das Startjahr der Einkommensquelle ist das erste Jahr der Witwenrente. Die Beträge gelten für dieses Jahr
          und wachsen mit der Anpassungsrate. Der Rentenwert stammt aus der Tabelle bis 2026 und wächst danach mit
          derselben Rate. Der Rentenfreibetrag bleibt ab dem Folgejahr fest. Berechnet wird die große Witwenrente
          ohne Sterbevierteljahr und ohne Werbungskosten-Pauschbetrag. Der Rentenwert gilt vereinfacht für das ganze
          Kalenderjahr (Anpassung am 1. Juli). Starb der Partner vor dem ersten Rentenbezug, gilt das Startjahr der
          Witwenrente für den Besteuerungsanteil. Bei Bruttobeträgen berechnet die Karte den Monatsbetrag der Quelle
          selbst und überschreibt einen eingegebenen Betrag. Nicht berücksichtigt sind die kleine Witwenrente (25 %)
          und die 60-%-Regel des alten Rechts.
        </p>
      </CardContent>
    </Card>
  )
}
