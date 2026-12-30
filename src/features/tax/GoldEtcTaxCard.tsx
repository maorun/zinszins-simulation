import { useMemo, useState } from 'react'
import { CollapsibleCard, CollapsibleCardContent, CollapsibleCardHeader } from '~/components/ui/collapsible-card'
import { Input } from '~/components/ui/input'
import { Label } from '~/components/ui/label'
import { compareGoldEtcTax, type EtcTaxResult, type GoldEtcTaxComparison } from '@domain/gold-etc-tax'
import { formatCurrency } from '~/utils/currency'
import { useFormId } from '~/utils/unique-id'

interface FormState {
  purchaseCost: number
  saleProceeds: number
  holdingMonths: number
  personalIncomeTaxPercent: number
  sparerPauschbetrag: number
  churchTaxPercent: number
}

const DEFAULT_FORM_STATE: FormState = {
  purchaseCost: 10000,
  saleProceeds: 15000,
  holdingMonths: 14,
  personalIncomeTaxPercent: 35,
  sparerPauschbetrag: 1000,
  churchTaxPercent: 0,
}

function parseNonNegative(value: string): number {
  const parsed = Number.parseFloat(value)
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0
}

function GoldEtcInfoBanner() {
  return (
    <div className="text-sm text-muted-foreground bg-amber-50 border border-amber-200 rounded-lg p-3">
      <p className="font-medium text-amber-900 mb-1">🥇 Physischer Gold-ETC vs. Swap-ETC</p>
      <p className="text-xs text-amber-800">
        Physisch besicherte Gold-ETCs mit Auslieferungsanspruch (z. B. Xetra-Gold, Euwax Gold II) sind nach
        über 12 Monaten Haltedauer steuerfrei (§ 23 EStG; bei ≤ 12 Monaten gilt die 1.000-€-Freigrenze).
        Nicht-physische/Swap-ETCs unterliegen stets der Abgeltungsteuer (26,375 % zzgl. ggf. Kirchensteuer).
      </p>
    </div>
  )
}

function NumericField({
  id,
  label,
  value,
  step = '1',
  max,
  onChange,
}: {
  id: string
  label: string
  value: number
  step?: string
  max?: string
  onChange: (value: number) => void
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type="number"
        min="0"
        max={max}
        step={step}
        value={value}
        onChange={e => onChange(parseNonNegative(e.target.value))}
      />
    </div>
  )
}

interface FieldDefinition {
  key: keyof FormState
  label: string
  step: string
  max?: number
}

const INPUT_FIELDS: FieldDefinition[] = [
  { key: 'purchaseCost', label: 'Anschaffungskosten (€)', step: '100' },
  { key: 'saleProceeds', label: 'Verkaufserlös (€)', step: '100' },
  { key: 'holdingMonths', label: 'Haltedauer (Monate)', step: '1' },
  { key: 'personalIncomeTaxPercent', label: 'Persönlicher Steuersatz (%)', step: '1', max: 100 },
  { key: 'sparerPauschbetrag', label: 'Sparer-Pauschbetrag (€)', step: '100' },
  { key: 'churchTaxPercent', label: 'Kirchensteuer (%)', step: '1', max: 20 },
]

function GoldEtcInputGrid({
  form,
  onChange,
}: {
  form: FormState
  onChange: (patch: Partial<FormState>) => void
}) {
  const baseId = useFormId('gold-etc', 'field')

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {INPUT_FIELDS.map(field => (
        <NumericField
          key={field.key}
          id={`${baseId}-${field.key}`}
          label={field.label}
          value={form[field.key]}
          step={field.step}
          max={field.max !== undefined ? String(field.max) : undefined}
          onChange={(val) => {
            const clamped = field.max !== undefined ? Math.min(field.max, val) : val
            onChange({ [field.key]: clamped })
          }}
        />
      ))}
    </div>
  )
}

function EtcResultColumn({
  title,
  result,
  highlight,
}: {
  title: string
  result: EtcTaxResult
  highlight: boolean
}) {
  const containerClass = highlight
    ? 'p-4 rounded-lg border bg-green-50 border-green-200'
    : 'p-4 rounded-lg border bg-slate-50 border-slate-200'

  return (
    <div className={containerClass}>
      <h4 className="font-medium text-sm mb-1">{title}</h4>
      <p className="text-xs text-muted-foreground mb-3">{result.holdingPeriodLabel}</p>
      <div className="space-y-1.5 text-sm">
        <div className="flex justify-between">
          <span>Steuerpflichtiger Gewinn:</span>
          <span className="font-medium">{formatCurrency(result.taxableGain)}</span>
        </div>
        <div className="flex justify-between">
          <span>Steuerbetrag:</span>
          <span className="font-medium">{formatCurrency(result.taxAmount)}</span>
        </div>
        <div className="flex justify-between pt-1.5 border-t border-black/10">
          <span className="font-medium">Nettoerlös:</span>
          <span className="font-bold">{formatCurrency(result.netProceeds)}</span>
        </div>
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>Nettorendite:</span>
          <span>{(result.netReturnRate * 100).toFixed(2)} %</span>
        </div>
      </div>
    </div>
  )
}

function ComparisonSummary({ comparison }: { comparison: GoldEtcTaxComparison }) {
  const diffLabel = comparison.netProceedsDifference >= 0
    ? 'Vorteil physischer ETC'
    : 'Vorteil Swap-ETC'
  const absDiff = Math.abs(comparison.netProceedsDifference)
  const returnDiffPp = (comparison.netReturnDifference * 100).toFixed(2)

  return (
    <div className="p-3 rounded-lg bg-blue-50 border border-blue-200 text-sm space-y-1">
      <div className="flex justify-between font-medium text-blue-900">
        <span>{diffLabel}:</span>
        <span>{formatCurrency(absDiff)}</span>
      </div>
      <div className="flex justify-between text-xs text-blue-800">
        <span>Nettorendite-Differenz (physisch vs. Swap):</span>
        <span>{returnDiffPp} Prozentpunkte</span>
      </div>
    </div>
  )
}

export interface GoldEtcTaxCardProps {
  defaultOpen?: boolean
}

/**
 * Calculator comparing German tax treatment of physical-delivery gold ETCs
 * versus swap-based / non-physical gold ETCs.
 */
export function GoldEtcTaxCard({ defaultOpen = false }: GoldEtcTaxCardProps) {
  const [form, setForm] = useState<FormState>(DEFAULT_FORM_STATE)

  const comparison = useMemo(
    () =>
      compareGoldEtcTax({
        purchaseCost: form.purchaseCost,
        saleProceeds: form.saleProceeds,
        holdingMonths: form.holdingMonths,
        personalIncomeTaxRate: form.personalIncomeTaxPercent / 100,
        sparerPauschbetrag: form.sparerPauschbetrag,
        churchTaxRate: form.churchTaxPercent / 100,
      }),
    [form],
  )

  const handlePatch = (patch: Partial<FormState>) => {
    setForm(prev => ({ ...prev, ...patch }))
  }

  return (
    <CollapsibleCard defaultOpen={defaultOpen}>
      <CollapsibleCardHeader titleClassName="text-left" simplifiedPadding>
        🥇 Gold- &amp; ETC-Haltefrist-Steuerrechner (§ 23 EStG)
      </CollapsibleCardHeader>
      <CollapsibleCardContent>
        <GoldEtcInfoBanner />
        <GoldEtcInputGrid form={form} onChange={handlePatch} />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <EtcResultColumn
            title="Physischer Gold-ETC (z. B. Xetra-Gold)"
            result={comparison.physicalEtc}
            highlight={comparison.netProceedsDifference > 0}
          />
          <EtcResultColumn
            title="Swap- / Nicht-physischer ETC"
            result={comparison.swapEtc}
            highlight={comparison.netProceedsDifference < 0}
          />
        </div>
        <ComparisonSummary comparison={comparison} />
      </CollapsibleCardContent>
    </CollapsibleCard>
  )
}
