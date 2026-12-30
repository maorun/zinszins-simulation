import { useState, useMemo } from 'react'
import {
  CollapsibleCard,
  CollapsibleCardHeader,
  CollapsibleCardContent,
} from '../../components/ui/collapsible-card'
import { Input } from '../../components/ui/input'
import { Label } from '../../components/ui/label'
import { Button } from '../../components/ui/button'
import { Scale, TrendingUp, PiggyBank } from 'lucide-react'
import { compareLumpSumVsDca, type LumpSumVsDcaResult, type StrategyOutcome } from '@domain/lump-sum-vs-dca'
import { DEFAULT_TAX_RATES, FREIBETRAG_CONSTANTS } from '@domain/tax-constants'
import { formatCurrency } from '../../utils/currency'
import { generateFormId } from '../../utils/unique-id'

interface FormState {
  investmentAmount: number
  phasingMonths: number
  horizonYears: number
  annualReturnPercent: number
  cashInterestPercent: number
  sparerPauschbetrag: number
  teilfreistellungPercent: number
}

const PHASING_PRESETS = [6, 12, 24, 36] as const

function createDefaultFormState(): FormState {
  return {
    investmentAmount: 50000,
    phasingMonths: 12,
    horizonYears: 10,
    annualReturnPercent: 7,
    cashInterestPercent: 2,
    sparerPauschbetrag: FREIBETRAG_CONSTANTS.INDIVIDUAL,
    teilfreistellungPercent: DEFAULT_TAX_RATES.TEILFREISTELLUNGSQUOTE_AKTIEN * 100,
  }
}

interface NumberFieldProps {
  id: string
  label: string
  value: number
  min?: number
  max?: number
  step?: number
  onChange: (value: number) => void
}

function NumberField({ id, label, value, min = 0, max, step = 1, onChange }: NumberFieldProps) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-xs font-medium">
        {label}
      </Label>
      <Input
        id={id}
        type="number"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={e => onChange(parseFloat(e.target.value) || 0)}
      />
    </div>
  )
}

interface ParameterFormProps {
  form: FormState
  onUpdate: <K extends keyof FormState>(key: K, value: FormState[K]) => void
}

function useParameterFieldIds() {
  return useMemo(
    () => ({
      amount: generateFormId('lump-sum-dca', 'amount'),
      phasing: generateFormId('lump-sum-dca', 'phasing'),
      horizon: generateFormId('lump-sum-dca', 'horizon'),
      returnRate: generateFormId('lump-sum-dca', 'return'),
      cashRate: generateFormId('lump-sum-dca', 'cash-rate'),
      freibetrag: generateFormId('lump-sum-dca', 'freibetrag'),
      teilfreistellung: generateFormId('lump-sum-dca', 'teilfreistellung'),
    }),
    [],
  )
}

function PhasingPresetButtons({
  phasingMonths,
  onSelect,
}: {
  phasingMonths: number
  onSelect: (months: number) => void
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-xs text-muted-foreground">Schnellwahl Staffelung:</span>
      {PHASING_PRESETS.map(months => (
        <Button
          key={months}
          type="button"
          variant={phasingMonths === months ? 'default' : 'outline'}
          size="sm"
          onClick={() => onSelect(months)}
        >
          {months} Monate
        </Button>
      ))}
    </div>
  )
}

function CoreParameterFields({ form, onUpdate }: ParameterFormProps) {
  const ids = useParameterFieldIds()
  return (
    <>
      <NumberField
        id={ids.amount}
        label="Anlagebetrag (€)"
        value={form.investmentAmount}
        step={1000}
        onChange={v => onUpdate('investmentAmount', v)}
      />
      <NumberField
        id={ids.phasing}
        label="Staffelungsdauer (Monate)"
        value={form.phasingMonths}
        min={1}
        max={120}
        onChange={v => onUpdate('phasingMonths', v)}
      />
      <NumberField
        id={ids.horizon}
        label="Anlagehorizont (Jahre)"
        value={form.horizonYears}
        min={1}
        max={50}
        onChange={v => onUpdate('horizonYears', v)}
      />
      <NumberField
        id={ids.returnRate}
        label="Erwartete Rendite (% p.a.)"
        value={form.annualReturnPercent}
        min={-20}
        max={30}
        step={0.5}
        onChange={v => onUpdate('annualReturnPercent', v)}
      />
    </>
  )
}

function TaxAndCashParameterFields({ form, onUpdate }: ParameterFormProps) {
  const ids = useParameterFieldIds()
  return (
    <>
      <NumberField
        id={ids.cashRate}
        label="Tagesgeldzins auf Reserve (% p.a.)"
        value={form.cashInterestPercent}
        max={15}
        step={0.25}
        onChange={v => onUpdate('cashInterestPercent', v)}
      />
      <NumberField
        id={ids.freibetrag}
        label="Sparer-Pauschbetrag (€)"
        value={form.sparerPauschbetrag}
        step={100}
        onChange={v => onUpdate('sparerPauschbetrag', v)}
      />
      <NumberField
        id={ids.teilfreistellung}
        label="Teilfreistellung (%)"
        value={form.teilfreistellungPercent}
        max={100}
        step={5}
        onChange={v => onUpdate('teilfreistellungPercent', v)}
      />
    </>
  )
}

function ParameterForm({ form, onUpdate }: ParameterFormProps) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        <CoreParameterFields form={form} onUpdate={onUpdate} />
        <TaxAndCashParameterFields form={form} onUpdate={onUpdate} />
      </div>
      <PhasingPresetButtons phasingMonths={form.phasingMonths} onSelect={months => onUpdate('phasingMonths', months)} />
    </div>
  )
}

interface OutcomeBoxProps {
  title: string
  subtitle: string
  outcome: StrategyOutcome
  isWinner: boolean
  icon: 'lump-sum' | 'dca'
}

function OutcomeBox({ title, subtitle, outcome, isWinner, icon }: OutcomeBoxProps) {
  const borderClass = isWinner ? 'border-emerald-300 bg-emerald-50/50' : 'border-gray-200 bg-gray-50/60'

  return (
    <div className={`rounded-lg border p-4 space-y-2 ${borderClass}`}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {icon === 'lump-sum' ? (
            <TrendingUp className="h-4 w-4 text-emerald-700" />
          ) : (
            <PiggyBank className="h-4 w-4 text-blue-700" />
          )}
          <div>
            <h4 className="font-semibold text-sm">{title}</h4>
            <p className="text-xs text-muted-foreground">{subtitle}</p>
          </div>
        </div>
        {isWinner && (
          <span className="text-xs font-medium px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
            Vorteilhaft
          </span>
        )}
      </div>

      <div className="space-y-1 pt-1 text-sm">
        <div className="flex justify-between">
          <span className="text-muted-foreground">Endvermögen (netto):</span>
          <span className="font-semibold">{formatCurrency(outcome.netTerminalWealth)}</span>
        </div>
        <div className="flex justify-between text-xs">
          <span className="text-muted-foreground">Endvermögen (brutto):</span>
          <span>{formatCurrency(outcome.grossTerminalWealth)}</span>
        </div>
        <div className="flex justify-between text-xs">
          <span className="text-muted-foreground">Steuern gesamt (inkl. Vorabpauschale):</span>
          <span>{formatCurrency(outcome.totalTaxPaid)}</span>
        </div>
        {outcome.totalCashInterest > 0 && (
          <div className="flex justify-between text-xs">
            <span className="text-muted-foreground">Zinsertrag Reserve:</span>
            <span>{formatCurrency(outcome.totalCashInterest)}</span>
          </div>
        )}
      </div>
    </div>
  )
}

function DifferenceBanner({ result }: { result: LumpSumVsDcaResult }) {
  const absDiff = Math.abs(result.netDifference)
  const absPct = Math.abs(result.percentageAdvantage).toFixed(2).replace('.', ',')

  let summaryText = 'Beide Strategien führen zum gleichen Netto-Endvermögen.'
  if (result.advantageStrategy === 'lump-sum') {
    summaryText = `Einmalanlage liegt um ${formatCurrency(absDiff)} (+${absPct} %) vor der Sparplan-Staffelung.`
  } else if (result.advantageStrategy === 'dca') {
    summaryText = `Sparplan-Staffelung liegt um ${formatCurrency(absDiff)} (+${absPct} %) vor der Einmalanlage.`
  }

  return (
    <div className="rounded-lg border border-blue-200 bg-blue-50/70 p-3 text-sm text-blue-950">
      <span className="font-medium">Netto-Ergebnisvergleich: </span>
      <span data-testid="net-difference-summary">{summaryText}</span>
    </div>
  )
}

function YearlyBreakdownTable({ result }: { result: LumpSumVsDcaResult }) {
  return (
    <div className="overflow-x-auto rounded-lg border">
      <table className="w-full text-xs">
        <thead className="bg-muted/50 text-left">
          <tr>
            <th className="p-2 font-medium">Jahr</th>
            <th className="p-2 font-medium text-right">Einmalanlage (netto)</th>
            <th className="p-2 font-medium text-right">Sparplan (netto)</th>
            <th className="p-2 font-medium text-right">Netto-Differenz</th>
          </tr>
        </thead>
        <tbody>
          {result.yearlyBreakdown.map(row => (
            <tr key={row.year} className="border-t">
              <td className="p-2">{row.year}</td>
              <td className="p-2 text-right">{formatCurrency(row.lumpSumNet)}</td>
              <td className="p-2 text-right">{formatCurrency(row.dcaNet)}</td>
              <td className="p-2 text-right font-medium">{formatCurrency(row.netDifference)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function OutcomeGrid({ result }: { result: LumpSumVsDcaResult }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <OutcomeBox
        title="Einmalanlage"
        subtitle="Sofortige Investition des Gesamtbetrags"
        outcome={result.lumpSum}
        isWinner={result.advantageStrategy === 'lump-sum'}
        icon="lump-sum"
      />
      <OutcomeBox
        title="Sparplan-Staffelung (DCA)"
        subtitle={`Gestaffelt über ${result.effectivePhasingMonths} Monate`}
        outcome={result.dca}
        isWinner={result.advantageStrategy === 'dca'}
        icon="dca"
      />
    </div>
  )
}

export function LumpSumVsDcaCard() {
  const [form, setForm] = useState<FormState>(createDefaultFormState)

  const handleUpdate = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm(prev => ({ ...prev, [key]: value }))
  }

  const result = useMemo(
    () =>
      compareLumpSumVsDca({
        investmentAmount: form.investmentAmount,
        phasingMonths: form.phasingMonths,
        horizonYears: form.horizonYears,
        annualReturnRate: form.annualReturnPercent / 100,
        cashInterestRate: form.cashInterestPercent / 100,
        sparerPauschbetrag: form.sparerPauschbetrag,
        teilfreistellung: form.teilfreistellungPercent / 100,
      }),
    [form],
  )

  return (
    <CollapsibleCard>
      <CollapsibleCardHeader>
        <div className="flex items-center gap-2">
          <Scale className="h-5 w-5 text-blue-600" />
          <span>Einmalanlage vs. Sparplan-Staffelung (Cost-Averaging)</span>
        </div>
      </CollapsibleCardHeader>
      <CollapsibleCardContent>
        <p className="text-xs text-muted-foreground">
          Deterministischer Vergleich zwischen sofortiger Einmalanlage und gestaffelter monatlicher Investition
          inklusive Abgeltungsteuer, Teilfreistellung, Sparer-Pauschbetrag und Vorabpauschale.
        </p>

        <ParameterForm form={form} onUpdate={handleUpdate} />
        <OutcomeGrid result={result} />
        <DifferenceBanner result={result} />
        <YearlyBreakdownTable result={result} />
      </CollapsibleCardContent>
    </CollapsibleCard>
  )
}
