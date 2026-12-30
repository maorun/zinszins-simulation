import { useMemo, useState } from 'react'
import { CollapsibleCard, CollapsibleCardContent, CollapsibleCardHeader } from '~/components/ui/collapsible-card'
import { Input } from '~/components/ui/input'
import { Label } from '~/components/ui/label'
import { simulateBridgePhase, type BridgePhaseResult } from '@domain/bridge-phase'
import { formatCurrency } from '~/utils/currency'
import { useFormId } from '~/utils/unique-id'

interface FormState {
  startingPortfolio: number
  earlyRetirementAge: number
  pensionOnsetAge: number
  endAge: number
  expectedReturnPercent: number
  monthlyNetSpending: number
  monthlyVoluntaryGkvPv: number
  monthlyNetStatutoryPension: number
  gainsTaxRatePercent: number
}

const DEFAULT_FORM_STATE: FormState = {
  startingPortfolio: 600000,
  earlyRetirementAge: 58,
  pensionOnsetAge: 67,
  endAge: 90,
  expectedReturnPercent: 5,
  monthlyNetSpending: 2500,
  monthlyVoluntaryGkvPv: 450,
  monthlyNetStatutoryPension: 1500,
  gainsTaxRatePercent: 26.375,
}

interface FieldDefinition {
  key: keyof FormState
  label: string
  step: string
  min?: string
  max?: string
}

const INPUT_FIELDS: FieldDefinition[] = [
  { key: 'startingPortfolio', label: 'Startvermögen (€)', step: '5000', min: '0' },
  { key: 'earlyRetirementAge', label: 'Frührentenalter (Jahre)', step: '1', min: '18', max: '100' },
  { key: 'pensionOnsetAge', label: 'Renteneintrittsalter (Jahre)', step: '1', min: '18', max: '100' },
  { key: 'endAge', label: 'Planungshorizont Endalter', step: '1', min: '18', max: '120' },
  { key: 'expectedReturnPercent', label: 'Erwartete Rendite (% p.a.)', step: '0.1', min: '-50', max: '30' },
  { key: 'monthlyNetSpending', label: 'Monatlicher Nettobedarf (€)', step: '100', min: '0' },
  { key: 'monthlyVoluntaryGkvPv', label: 'Freiwillige GKV/PV monatlich (€)', step: '25', min: '0' },
  { key: 'monthlyNetStatutoryPension', label: 'Netto-Altersrente monatlich (€)', step: '50', min: '0' },
  { key: 'gainsTaxRatePercent', label: 'Steuersatz auf Erträge (%)', step: '0.5', min: '0', max: '100' },
]

function parseNumber(value: string, minValue: number): number {
  const parsed = Number.parseFloat(value)
  return Number.isFinite(parsed) ? Math.max(minValue, parsed) : minValue
}

function BridgePhaseInfoBanner() {
  return (
    <div className="text-sm text-muted-foreground bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-lg p-3">
      <p className="font-medium text-blue-900 dark:text-blue-100 mb-1">
        🌉 Vorruhestand-Überbrückungsrechner (Bridge-Phase)
      </p>
      <p className="text-xs text-blue-800 dark:text-blue-200">
        Berechnet den erhöhten Kapitalbedarf zwischen Frührente und gesetzlichem Rentenbeginn (inkl. freiwilliger
        GKV/PV-Beiträge) sowie die geringere Restentnahme nach Renteneintritt.
      </p>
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
  const minVal = field.min !== undefined ? Number.parseFloat(field.min) : 0
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{field.label}</Label>
      <Input
        id={id}
        type="number"
        min={field.min ?? '0'}
        max={field.max}
        step={field.step}
        value={value}
        onChange={e => onChange(parseNumber(e.target.value, minVal))}
      />
    </div>
  )
}

function BridgePhaseInputGrid({
  form,
  onChange,
}: {
  form: FormState
  onChange: (patch: Partial<FormState>) => void
}) {
  const baseId = useFormId('bridge-phase', 'field')

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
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

function PhaseSummaryColumns({
  result,
  monthlyVoluntaryGkvPv,
  monthlyNetStatutoryPension,
}: {
  result: BridgePhaseResult
  monthlyVoluntaryGkvPv: number
  monthlyNetStatutoryPension: number
}) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className="p-4 rounded-lg border bg-amber-50/70 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800 space-y-1.5 text-sm">
        <h4 className="font-medium text-amber-900 dark:text-amber-100">
          Überbrückungsphase ({result.bridgeYears} Jahre)
        </h4>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Jährliche Depotentnahme:</span>
          <span className="font-bold">{formatCurrency(result.bridgeAnnualWithdrawal)}</span>
        </div>
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>Davon GKV/PV (jährlich):</span>
          <span>{formatCurrency(monthlyVoluntaryGkvPv * 12)}</span>
        </div>
        <div className="flex justify-between pt-1.5 border-t border-black/10 dark:border-white/10">
          <span>Depot bei Rentenbeginn:</span>
          <span className="font-semibold">{formatCurrency(result.portfolioAtPensionOnset)}</span>
        </div>
      </div>

      <div className="p-4 rounded-lg border bg-slate-50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-700 space-y-1.5 text-sm">
        <h4 className="font-medium text-slate-900 dark:text-slate-100">Ab Renteneintritt</h4>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Jährliche Restentnahme:</span>
          <span className="font-bold">{formatCurrency(result.postPensionAnnualWithdrawal)}</span>
        </div>
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>Gesetzliche Netto-Rente (jährlich):</span>
          <span>{formatCurrency(monthlyNetStatutoryPension * 12)}</span>
        </div>
        <div className="flex justify-between pt-1.5 border-t border-black/10 dark:border-white/10">
          <span>Endvermögen im Zielalter:</span>
          <span className="font-semibold">{formatCurrency(result.finalPortfolioAtEndAge)}</span>
        </div>
      </div>
    </div>
  )
}

function HorizonStatusBanner({ result }: { result: BridgePhaseResult }) {
  const statusClass = result.survivedFullHorizon
    ? 'bg-green-50 dark:bg-green-950/30 border-green-200 dark:border-green-800 text-green-900 dark:text-green-100'
    : 'bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-800 text-red-900 dark:text-red-100'

  const statusText = result.survivedFullHorizon
    ? `Kapital reicht über den gesamten Planungshorizont (Restvermögen: ${formatCurrency(result.finalPortfolioAtEndAge)}).`
    : `Kapitalverzehr vorzeitig im Alter von ${result.depletionAge} Jahren.`

  return (
    <div className={`p-3 rounded-lg border text-sm font-medium ${statusClass}`} role="status">
      {statusText}
    </div>
  )
}

export interface BridgePhaseCardProps {
  defaultOpen?: boolean
}

/**
 * Interactive calculator modeling early retirement bridge-phase withdrawals
 * before statutory pension onset and reduced withdrawals thereafter.
 */
export function BridgePhaseCard({ defaultOpen = false }: BridgePhaseCardProps) {
  const [form, setForm] = useState<FormState>(DEFAULT_FORM_STATE)

  const result = useMemo(() => {
    const earlyRetirementAge = Math.max(18, Math.round(form.earlyRetirementAge))
    const pensionOnsetAge = Math.max(earlyRetirementAge, Math.round(form.pensionOnsetAge))
    const endAge = Math.max(pensionOnsetAge, Math.round(form.endAge))

    return simulateBridgePhase({
      startingPortfolio: form.startingPortfolio,
      earlyRetirementAge,
      pensionOnsetAge,
      endAge,
      expectedReturnPercent: form.expectedReturnPercent,
      monthlyNetSpending: form.monthlyNetSpending,
      monthlyVoluntaryGkvPv: form.monthlyVoluntaryGkvPv,
      monthlyNetStatutoryPension: form.monthlyNetStatutoryPension,
      gainsTaxRatePercent: Math.min(100, Math.max(0, form.gainsTaxRatePercent)),
    })
  }, [form])

  const handlePatch = (patch: Partial<FormState>) => {
    setForm(prev => ({ ...prev, ...patch }))
  }

  return (
    <CollapsibleCard defaultOpen={defaultOpen}>
      <CollapsibleCardHeader titleClassName="text-left" simplifiedPadding>
        🌉 Vorruhestand-Überbrückungsrechner (Bridge-Phase)
      </CollapsibleCardHeader>
      <CollapsibleCardContent>
        <BridgePhaseInfoBanner />
        <BridgePhaseInputGrid form={form} onChange={handlePatch} />
        <PhaseSummaryColumns
          result={result}
          monthlyVoluntaryGkvPv={form.monthlyVoluntaryGkvPv}
          monthlyNetStatutoryPension={form.monthlyNetStatutoryPension}
        />
        <HorizonStatusBanner result={result} />
      </CollapsibleCardContent>
    </CollapsibleCard>
  )
}
