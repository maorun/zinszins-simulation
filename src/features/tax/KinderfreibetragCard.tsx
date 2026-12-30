import { useMemo, useState } from 'react'
import { CollapsibleCard, CollapsibleCardContent, CollapsibleCardHeader } from '~/components/ui/collapsible-card'
import { Input } from '~/components/ui/input'
import { Label } from '~/components/ui/label'
import { Switch } from '~/components/ui/switch'
import {
  calculateKinderfreibetragOptimization,
  type ChildSavingsProjection,
  type KinderfreibetragFilingStatus,
  type KinderfreibetragResult,
  type SupportedKinderfreibetragYear,
} from '@domain/kinderfreibetrag'
import { formatCurrency } from '~/utils/currency'
import { useFormId } from '~/utils/unique-id'

interface FormState {
  taxYear: SupportedKinderfreibetragYear
  filingStatus: KinderfreibetragFilingStatus
  numberOfChildren: number
  monthlyKindergeld: number
  marginalIncomeTaxPercent: number
  churchTaxPercent: number
  includeSoli: boolean
  investmentYears: number
  expectedReturnPercent: number
}

const DEFAULT_FORM_STATE: FormState = {
  taxYear: 2026,
  filingStatus: 'married',
  numberOfChildren: 1,
  monthlyKindergeld: 255,
  marginalIncomeTaxPercent: 35,
  churchTaxPercent: 0,
  includeSoli: true,
  investmentYears: 18,
  expectedReturnPercent: 7,
}

function parseNonNegative(value: string, min = 0): number {
  const parsed = Number.parseFloat(value)
  return Number.isFinite(parsed) && parsed >= min ? parsed : min
}

function KinderfreibetragInfoBanner() {
  return (
    <div className="text-sm text-muted-foreground bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-lg p-3">
      <p className="font-medium text-amber-900 dark:text-amber-100 mb-1">
        👶 Günstigerprüfung: Kindergeld vs. Kinderfreibetrag (§ 32 Abs. 6 EStG)
      </p>
      <p className="text-xs text-amber-800 dark:text-amber-200">
        Das Finanzamt prüft automatisch, ob das gezahlte Kindergeld oder die Steuerersparnis durch den
        Kinderfreibetrag inkl. BEA-Freibetrag (2025: 9.600 € / 2026: 9.756 € je Kind, halbiert bei
        Einzelveranlagung) günstiger ist.
      </p>
    </div>
  )
}

function ToggleOptionButton({
  active,
  label,
  onClick,
}: {
  active: boolean
  label: string
  onClick: () => void
}) {
  const activeClass = active
    ? 'bg-primary text-primary-foreground border-primary'
    : 'bg-background text-foreground border-input hover:bg-muted'

  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors ${activeClass}`}
    >
      {label}
    </button>
  )
}

function TaxYearAndStatusControls({
  form,
  onChange,
}: {
  form: FormState
  onChange: (patch: Partial<FormState>) => void
}) {
  const soliId = useFormId('kinderfreibetrag', 'soli')

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 p-3 rounded-lg border border-border bg-muted/40">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-muted-foreground">Steuerjahr:</span>
        <ToggleOptionButton
          active={form.taxYear === 2025}
          label="2025 (9.600 €)"
          onClick={() => onChange({ taxYear: 2025 })}
        />
        <ToggleOptionButton
          active={form.taxYear === 2026}
          label="2026 (9.756 €)"
          onClick={() => onChange({ taxYear: 2026 })}
        />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-muted-foreground">Veranlagung:</span>
        <ToggleOptionButton
          active={form.filingStatus === 'married'}
          label="Zusammenveranlagt"
          onClick={() => onChange({ filingStatus: 'married' })}
        />
        <ToggleOptionButton
          active={form.filingStatus === 'single'}
          label="Einzelveranlagt / Getrennt"
          onClick={() => onChange({ filingStatus: 'single' })}
        />
      </div>
      <div className="flex items-center gap-2">
        <Switch
          id={soliId}
          checked={form.includeSoli}
          onCheckedChange={checked => onChange({ includeSoli: checked })}
        />
        <Label htmlFor={soliId} className="text-xs cursor-pointer">
          SolZ (5,5 %) berücksichtigen
        </Label>
      </div>
    </div>
  )
}

interface NumericFieldConfig {
  key: keyof Pick<
    FormState,
    | 'numberOfChildren'
    | 'monthlyKindergeld'
    | 'marginalIncomeTaxPercent'
    | 'churchTaxPercent'
    | 'investmentYears'
    | 'expectedReturnPercent'
  >
  label: string
  min: number
  max?: number
  step: string
}

const NUMERIC_FIELDS: NumericFieldConfig[] = [
  { key: 'numberOfChildren', label: 'Anzahl Kinder', min: 1, max: 10, step: '1' },
  { key: 'monthlyKindergeld', label: 'Kindergeld je Kind (€/Monat)', min: 0, step: '5' },
  { key: 'marginalIncomeTaxPercent', label: 'Grenzsteuersatz (%)', min: 0, max: 45, step: '1' },
  { key: 'churchTaxPercent', label: 'Kirchensteuer (%)', min: 0, max: 9, step: '1' },
  { key: 'investmentYears', label: 'ETF-Spardauer bis 18 J. (Jahre)', min: 0, max: 25, step: '1' },
  { key: 'expectedReturnPercent', label: 'Erwartete ETF-Rendite (% p.a.)', min: 0, max: 20, step: '0.5' },
]

function KinderfreibetragInputGrid({
  form,
  onChange,
}: {
  form: FormState
  onChange: (patch: Partial<FormState>) => void
}) {
  const baseId = useFormId('kinderfreibetrag', 'field')

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {NUMERIC_FIELDS.map(field => (
        <div key={field.key} className="space-y-1.5">
          <Label htmlFor={`${baseId}-${field.key}`}>{field.label}</Label>
          <Input
            id={`${baseId}-${field.key}`}
            type="number"
            min={String(field.min)}
            max={field.max !== undefined ? String(field.max) : undefined}
            step={field.step}
            value={form[field.key]}
            onChange={(e) => {
              const parsed = parseNonNegative(e.target.value, field.min)
              const clamped = field.max !== undefined ? Math.min(field.max, parsed) : parsed
              const normalized = field.key === 'numberOfChildren' ? Math.max(1, Math.round(clamped)) : clamped
              onChange({ [field.key]: normalized })
            }}
          />
        </div>
      ))}
    </div>
  )
}

function ComparisonColumn({
  title,
  subtitle,
  rows,
  highlight,
}: {
  title: string
  subtitle: string
  rows: Array<{ label: string, value: string, bold?: boolean }>
  highlight: boolean
}) {
  const boxClass = highlight
    ? 'p-4 rounded-lg border bg-green-50 dark:bg-green-950/30 border-green-200 dark:border-green-800'
    : 'p-4 rounded-lg border bg-muted/40 border-border'

  return (
    <div className={boxClass}>
      <h4 className="font-medium text-sm mb-1">{title}</h4>
      <p className="text-xs text-muted-foreground mb-3">{subtitle}</p>
      <div className="space-y-1.5 text-sm">
        {rows.map(row => (
          <div
            key={row.label}
            className={`flex justify-between ${row.bold ? 'pt-1.5 border-t border-border font-semibold' : ''}`}
          >
            <span>{row.label}:</span>
            <span>{row.value}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

function GuenstigerpruefungSummary({ result }: { result: KinderfreibetragResult }) {
  const isFreibetrag = result.favorableOption === 'kinderfreibetrag'
  const label = isFreibetrag ? 'Günstiger: Kinderfreibetrag' : 'Günstiger: Kindergeld'

  return (
    <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 text-sm space-y-1">
      <div className="flex justify-between font-medium text-blue-900 dark:text-blue-100">
        <span>{label}</span>
        <span>Vorteil: {formatCurrency(result.annualTaxAdvantage)} / Jahr</span>
      </div>
      <p className="text-xs text-blue-800 dark:text-blue-200">
        Effektiver Grenzsteuersatz inkl. SolZ/KiSt: {(result.effectiveMarginalTaxRate * 100).toFixed(2)} %
      </p>
    </div>
  )
}

function ChildSavingsProjectionBox({ projection }: { projection: ChildSavingsProjection }) {
  return (
    <div className="p-4 rounded-lg border border-border bg-muted/30 space-y-2">
      <div className="flex justify-between items-center">
        <h4 className="font-medium text-sm">📈 Kindergeld-ETF-Sparplan ({projection.investmentYears} Jahre)</h4>
        <span className="text-xs text-muted-foreground">
          {(projection.expectedAnnualReturn * 100).toFixed(1)} % p.a.
        </span>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm pt-1">
        <div>
          <p className="text-xs text-muted-foreground">Monatliche Sparrate</p>
          <p className="font-medium">{formatCurrency(projection.monthlyContribution)}</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Eingezahltes Kapital</p>
          <p className="font-medium">{formatCurrency(projection.totalContributions)}</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Erwarteter Gewinn</p>
          <p className="font-medium">{formatCurrency(projection.totalGain)}</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Endkapital mit 18</p>
          <p className="font-bold">{formatCurrency(projection.finalCapital)}</p>
        </div>
      </div>
    </div>
  )
}

function ComparisonColumns({ result }: { result: KinderfreibetragResult }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <ComparisonColumn
        title="Kindergeld"
        subtitle="Direkte monatliche Auszahlung"
        highlight={result.favorableOption === 'kindergeld'}
        rows={[
          { label: 'Gesamtauszahlung / Jahr', value: formatCurrency(result.annualKindergeldTotal) },
          {
            label: 'Angesetzt in Günstigerprüfung',
            value: formatCurrency(result.kindergeldInGuenstigerpruefung),
            bold: true,
          },
        ]}
      />
      <ComparisonColumn
        title="Kinderfreibetrag + BEA"
        subtitle={`Steuerjahr ${result.taxYear} (${result.filingStatus === 'married' ? 'voll' : 'halbiert'})`}
        highlight={result.favorableOption === 'kinderfreibetrag'}
        rows={[
          { label: 'Gesamter Freibetrag', value: formatCurrency(result.totalFreibetrag) },
          { label: 'Steuerersparnis / Jahr', value: formatCurrency(result.taxSavingsFromFreibetrag), bold: true },
        ]}
      />
    </div>
  )
}

export interface KinderfreibetragCardProps {
  defaultOpen?: boolean
}

/**
 * Calculator for German Kindergeld vs. Kinderfreibetrag Günstigerprüfung (§ 32 Abs. 6 EStG)
 * and projecting a monthly Kindergeld ETF savings plan until age 18.
 */
export function KinderfreibetragCard({ defaultOpen = false }: KinderfreibetragCardProps) {
  const [form, setForm] = useState<FormState>(DEFAULT_FORM_STATE)

  const result = useMemo(
    () =>
      calculateKinderfreibetragOptimization({
        taxYear: form.taxYear,
        filingStatus: form.filingStatus,
        numberOfChildren: form.numberOfChildren,
        monthlyKindergeld: form.monthlyKindergeld,
        marginalIncomeTaxRate: form.marginalIncomeTaxPercent / 100,
        churchTaxRate: form.churchTaxPercent / 100,
        includeSoli: form.includeSoli,
        investmentYears: form.investmentYears,
        expectedAnnualReturn: form.expectedReturnPercent / 100,
      }),
    [form],
  )

  const handlePatch = (patch: Partial<FormState>) => {
    setForm(prev => ({ ...prev, ...patch }))
  }

  return (
    <CollapsibleCard defaultOpen={defaultOpen}>
      <CollapsibleCardHeader titleClassName="text-left" simplifiedPadding>
        👶 Kindergeld- &amp; Kinderfreibetrag-Optimierer (§ 32 Abs. 6 EStG)
      </CollapsibleCardHeader>
      <CollapsibleCardContent>
        <KinderfreibetragInfoBanner />
        <TaxYearAndStatusControls form={form} onChange={handlePatch} />
        <KinderfreibetragInputGrid form={form} onChange={handlePatch} />
        <ComparisonColumns result={result} />
        <GuenstigerpruefungSummary result={result} />
        <ChildSavingsProjectionBox projection={result.childSavingsProjection} />
      </CollapsibleCardContent>
    </CollapsibleCard>
  )
}
