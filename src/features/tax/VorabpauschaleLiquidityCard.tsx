import { useMemo, useState } from 'react'
import { AlertTriangle, Calendar, CheckCircle2, Info } from 'lucide-react'
import { CollapsibleCard, CollapsibleCardContent, CollapsibleCardHeader } from '~/components/ui/collapsible-card'
import { Input } from '~/components/ui/input'
import { Label } from '~/components/ui/label'
import { formatCurrency } from '~/utils/currency'
import { useFormId } from '~/utils/unique-id'
import {
  calculateVorabpauschaleLiquidity,
  DEFAULT_VORABPAUSCHALE_LIQUIDITY_INPUT,
  type VorabpauschaleLiquidityInput,
  type VorabpauschaleLiquidityResult,
} from '@domain/vorabpauschale-liquidity'

interface FieldDefinition {
  key: keyof VorabpauschaleLiquidityInput
  label: string
  step: string
  min?: string
  max?: number
}

const INPUT_FIELDS: FieldDefinition[] = [
  { key: 'portfolioValue', label: 'Depotwert zu Jahresbeginn (€)', step: '1000', min: '0' },
  { key: 'basiszinsPercent', label: 'Basiszins (% p.a.)', step: '0.01', min: '0', max: 20 },
  { key: 'expectedReturnPercent', label: 'Erwartete Jahresrendite (%)', step: '0.5' },
  { key: 'teilfreistellungPercent', label: 'Teilfreistellung (%)', step: '5', min: '0', max: 100 },
  { key: 'remainingSparerPauschbetrag', label: 'Verbleibender Sparer-Pauschbetrag (€)', step: '100', min: '0' },
  { key: 'taxRatePercent', label: 'Steuersatz inkl. SolZ / KiSt (%)', step: '0.125', min: '0', max: 100 },
  { key: 'currentCashReserve', label: 'Aktuelle Cash-Reserve Verrechnungskonto (€)', step: '50', min: '0' },
]

function parseNumericInput(raw: string, allowNegative: boolean, max?: number): number {
  const parsed = Number.parseFloat(raw)
  if (!Number.isFinite(parsed)) return 0
  const floored = allowNegative ? parsed : Math.max(0, parsed)
  return max !== undefined ? Math.min(max, floored) : floored
}

function LiquidityInfoBanner() {
  return (
    <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm dark:border-blue-800 dark:bg-blue-950/30">
      <div className="flex items-start gap-2">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
        <p className="text-xs text-blue-900 dark:text-blue-100">
          Die Vorabpauschale wird im Januar direkt vom Verrechnungskonto abgebucht, sobald der
          Sparer-Pauschbetrag ausgeschöpft ist. Planen Sie rechtzeitig ausreichend Liquidität ein.
        </p>
      </div>
    </div>
  )
}

function NumericField({
  id,
  field,
  value,
  onChange,
}: {
  id: string
  field: FieldDefinition
  value: number
  onChange: (value: number) => void
}) {
  const allowNegative = field.min === undefined

  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{field.label}</Label>
      <Input
        id={id}
        type="number"
        min={field.min}
        max={field.max !== undefined ? String(field.max) : undefined}
        step={field.step}
        value={value}
        onChange={e => onChange(parseNumericInput(e.target.value, allowNegative, field.max))}
      />
    </div>
  )
}

function LiquidityInputGrid({
  form,
  onChange,
}: {
  form: VorabpauschaleLiquidityInput
  onChange: (patch: Partial<VorabpauschaleLiquidityInput>) => void
}) {
  const baseId = useFormId('vorabpauschale-liquidity', 'field')

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {INPUT_FIELDS.map(field => (
        <NumericField
          key={field.key}
          id={`${baseId}-${field.key}`}
          field={field}
          value={form[field.key]}
          onChange={val => onChange({ [field.key]: val })}
        />
      ))}
    </div>
  )
}

function LiquidityBreakdown({ result }: { result: VorabpauschaleLiquidityResult }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-900/50">
      <h4 className="mb-3 text-sm font-semibold text-slate-900 dark:text-slate-100">
        Geschätzte Januar-Steuerabbuchung
      </h4>
      <div className="space-y-2 text-sm">
        <div className="flex justify-between">
          <span className="text-muted-foreground">Basisertrag (Depotwert × Basiszins × 70 %):</span>
          <span className="font-medium">{formatCurrency(result.basisertrag)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Vorabpauschale (vor Teilfreistellung):</span>
          <span className="font-medium">{formatCurrency(result.vorabpauschaleBeforeTeilfreistellung)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Steuerpflichtig nach Teilfreistellung:</span>
          <span className="font-medium">{formatCurrency(result.taxableBeforeAllowance)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Genutzter Sparer-Pauschbetrag:</span>
          <span className="font-medium">{formatCurrency(result.allowanceUsed)}</span>
        </div>
        <div className="flex justify-between border-t border-slate-200 pt-2 dark:border-slate-700">
          <span className="font-medium">Steuerabbuchung im Januar:</span>
          <span className="font-bold">{formatCurrency(result.januaryTaxDebit)}</span>
        </div>
        <div className="flex justify-between">
          <span className="font-medium">Monatliche Rücklage (÷ 12):</span>
          <span className="font-bold">{formatCurrency(result.monthlyReserveNeeded)}</span>
        </div>
      </div>
    </div>
  )
}

function ShortfallStatusBanner({ result }: { result: VorabpauschaleLiquidityResult }) {
  if (result.hasShortfall) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-4 dark:border-red-800 dark:bg-red-950/30">
        <div className="flex items-start gap-2">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
          <div className="text-sm text-red-900 dark:text-red-100">
            <p className="font-semibold">Liquiditätslücke auf dem Verrechnungskonto</p>
            <p className="mt-1 text-xs">
              Fehlbetrag im Januar: <span className="font-bold">{formatCurrency(result.shortfall)}</span>. Legen Sie
              monatlich <span className="font-bold">{formatCurrency(result.monthlyReserveNeeded)}</span> zurück, um
              eine Kontoüberziehung zu vermeiden.
            </p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="rounded-lg border border-green-200 bg-green-50 p-4 dark:border-green-800 dark:bg-green-950/30">
      <div className="flex items-start gap-2">
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-green-600 dark:text-green-400" />
        <div className="text-sm text-green-900 dark:text-green-100">
          <p className="font-semibold">
            {result.isCoveredByAllowance
              ? 'Durch Sparer-Pauschbetrag gedeckt'
              : 'Cash-Reserve für Januar ausreichend'}
          </p>
          <p className="mt-1 text-xs">
            {result.isZeroDueToNegativeReturn
              ? 'Bei negativer oder nullprozentiger Jahresrendite fällt keine Vorabpauschale an.'
              : `Verbleibender Puffer nach Steuerabbuchung: ${formatCurrency(result.cashSurplus)}.`}
          </p>
        </div>
      </div>
    </div>
  )
}

export function VorabpauschaleLiquidityCard({ defaultOpen = false }: { defaultOpen?: boolean }) {
  const [form, setForm] = useState<VorabpauschaleLiquidityInput>(DEFAULT_VORABPAUSCHALE_LIQUIDITY_INPUT)
  const result = useMemo(() => calculateVorabpauschaleLiquidity(form), [form])

  const updateForm = (patch: Partial<VorabpauschaleLiquidityInput>) => {
    setForm(prev => ({ ...prev, ...patch }))
  }

  return (
    <CollapsibleCard defaultOpen={defaultOpen}>
      <CollapsibleCardHeader>
        <div className="flex items-center gap-2">
          <Calendar className="h-5 w-5 text-primary" />
          <span>Vorabpauschale-Liquiditätsplaner (Januar)</span>
        </div>
      </CollapsibleCardHeader>
      <CollapsibleCardContent>
        <LiquidityInfoBanner />
        <LiquidityInputGrid form={form} onChange={updateForm} />
        {result.isCappedByReturn && (
          <p className="text-xs text-amber-700 dark:text-amber-300">
            Hinweis: Die Vorabpauschale wurde auf den tatsächlichen Jahresgewinn begrenzt.
          </p>
        )}
        <LiquidityBreakdown result={result} />
        <ShortfallStatusBanner result={result} />
      </CollapsibleCardContent>
    </CollapsibleCard>
  )
}
