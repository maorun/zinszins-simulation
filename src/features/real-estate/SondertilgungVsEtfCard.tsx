import { useMemo, useState } from 'react'
import { Scale } from 'lucide-react'
import { compareSondertilgungVsEtf, type SondertilgungVsEtfInput, type SondertilgungVsEtfResult } from '@domain/sondertilgung-vs-etf'
import { CollapsibleCard, CollapsibleCardContent, CollapsibleCardHeader } from '../../components/ui/collapsible-card'
import { Input } from '../../components/ui/input'
import { Label } from '../../components/ui/label'
import { formatCurrency } from '../../utils/currency'
import { generateFormId } from '../../utils/unique-id'

const DEFAULT_INPUT: SondertilgungVsEtfInput = {
  loanPrincipal: 300000,
  loanInterestRatePercent: 3.5,
  monthlyRegularPayment: 1500,
  annualSurplusCash: 5000,
  annualSondertilgungLimitPercent: 5,
  etfGrossReturnPercent: 7.0,
  horizonYears: 10,
}

function parseNumberInput(value: string): number {
  const parsed = parseFloat(value)
  return Number.isNaN(parsed) ? 0 : parsed
}

function formatGermanPercent(value: number): string {
  return `${value.toFixed(2).replace('.', ',')} % p.a.`
}

function useSondertilgungIds() {
  return useMemo(
    () => ({
      loanPrincipal: generateFormId('sondertilgung-vs-etf', 'loan-principal'),
      loanInterestRatePercent: generateFormId('sondertilgung-vs-etf', 'loan-interest-rate'),
      monthlyRegularPayment: generateFormId('sondertilgung-vs-etf', 'monthly-payment'),
      annualSurplusCash: generateFormId('sondertilgung-vs-etf', 'annual-surplus'),
      annualSondertilgungLimitPercent: generateFormId('sondertilgung-vs-etf', 'sondertilgung-limit'),
      etfGrossReturnPercent: generateFormId('sondertilgung-vs-etf', 'etf-return'),
      horizonYears: generateFormId('sondertilgung-vs-etf', 'horizon-years'),
    }),
    [],
  )
}

interface NumericFieldProps {
  id: string
  label: string
  value: number
  min: number
  max?: number
  step: number
  onChange: (value: number) => void
}

function NumericField({ id, label, value, min, max, step, onChange }: NumericFieldProps) {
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
        onChange={e => onChange(parseNumberInput(e.target.value))}
      />
    </div>
  )
}

interface SondertilgungFormProps {
  state: SondertilgungVsEtfInput
  ids: ReturnType<typeof useSondertilgungIds>
  onChange: <K extends keyof SondertilgungVsEtfInput>(key: K, value: number) => void
}

function SondertilgungForm({ state, ids, onChange }: SondertilgungFormProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      <NumericField id={ids.loanPrincipal} label="Restschuld (€)" value={state.loanPrincipal} min={0} step={10000} onChange={v => onChange('loanPrincipal', v)} />
      <NumericField id={ids.loanInterestRatePercent} label="Sollzinssatz (% p.a.)" value={state.loanInterestRatePercent} min={0} max={15} step={0.1} onChange={v => onChange('loanInterestRatePercent', v)} />
      <NumericField id={ids.monthlyRegularPayment} label="Monatliche Rate (€)" value={state.monthlyRegularPayment} min={0} step={50} onChange={v => onChange('monthlyRegularPayment', v)} />
      <NumericField id={ids.annualSurplusCash} label="Jährlicher Überschuss (€)" value={state.annualSurplusCash} min={0} step={500} onChange={v => onChange('annualSurplusCash', v)} />
      <NumericField id={ids.annualSondertilgungLimitPercent} label="Sondertilgungsrecht (% p.a.)" value={state.annualSondertilgungLimitPercent} min={0} max={100} step={1} onChange={v => onChange('annualSondertilgungLimitPercent', v)} />
      <NumericField id={ids.etfGrossReturnPercent} label="ETF-Bruttorendite (% p.a.)" value={state.etfGrossReturnPercent} min={0} max={25} step={0.5} onChange={v => onChange('etfGrossReturnPercent', v)} />
      <NumericField id={ids.horizonYears} label="Betrachtungszeitraum (Jahre)" value={state.horizonYears} min={1} max={40} step={1} onChange={v => onChange('horizonYears', v)} />
    </div>
  )
}

function ResultKpiCard({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="p-3 rounded-lg bg-muted/50 dark:bg-slate-800/60 space-y-1">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-lg font-bold">{value}</p>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  )
}

function getBannerText(result: SondertilgungVsEtfResult): { title: string; style: string } {
  if (result.winner === 'etf') {
    return {
      title: `ETF-Sparplan im Vorteil um ${formatCurrency(Math.abs(result.netAdvantageEuros))}`,
      style: 'bg-emerald-50 border-emerald-200 text-emerald-900 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-200',
    }
  }
  if (result.winner === 'sondertilgung') {
    return {
      title: `Sondertilgung im Vorteil um ${formatCurrency(Math.abs(result.netAdvantageEuros))}`,
      style: 'bg-blue-50 border-blue-200 text-blue-900 dark:bg-blue-950/40 dark:border-blue-800 dark:text-blue-200',
    }
  }
  return {
    title: 'Beide Strategien sind nahezu ausgeglichen',
    style: 'bg-muted/50 border-border text-foreground',
  }
}

function SondertilgungResults({ result, horizonYears }: { result: SondertilgungVsEtfResult; horizonYears: number }) {
  const banner = getBannerText(result)

  return (
    <div className="space-y-4 pt-4 border-t">
      <div className={`p-3 rounded-lg border text-sm font-medium ${banner.style}`}>
        {banner.title}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <ResultKpiCard
          label="Break-Even ETF-Rendite"
          value={formatGermanPercent(result.breakEvenEtfGrossReturnPercent)}
          hint="Erforderliche Bruttorendite"
        />
        <ResultKpiCard
          label="Zinsersparnis (Sondertilgung)"
          value={formatCurrency(result.savedLoanInterest)}
          hint={`Restschuld-Reduzierung: ${formatCurrency(result.remainingDebtReduction)}`}
        />
        <ResultKpiCard
          label="ETF-Endwert (nach Steuern)"
          value={formatCurrency(result.etfAfterTaxTerminalValue)}
          hint={`Steuerabzug: ${formatCurrency(result.etfTaxAmount)}`}
        />
        <ResultKpiCard
          label={`Restschuld nach ${horizonYears} Jahren`}
          value={formatCurrency(result.remainingDebtWithSondertilgung)}
          hint={`Ohne Sondertilgung: ${formatCurrency(result.remainingDebtBaseline)}`}
        />
      </div>
    </div>
  )
}

/**
 * Comparison card: mortgage Sondertilgung (guaranteed interest savings) vs. ETF portfolio after German capital gains tax.
 */
export function SondertilgungVsEtfCard({ defaultOpen = false }: { defaultOpen?: boolean }) {
  const [state, setState] = useState<SondertilgungVsEtfInput>(DEFAULT_INPUT)
  const ids = useSondertilgungIds()

  const result = useMemo(() => compareSondertilgungVsEtf(state), [state])

  const handleFieldChange = <K extends keyof SondertilgungVsEtfInput>(key: K, value: number) => {
    setState(prev => ({ ...prev, [key]: value }))
  }

  return (
    <CollapsibleCard defaultOpen={defaultOpen} hideId="sondertilgung-vs-etf" hideTitle="Sondertilgung vs. ETF-Sparplan">
      <CollapsibleCardHeader>
        <span className="flex items-center gap-2">
          <Scale className="h-5 w-5 text-blue-600 dark:text-blue-400" />
          <span>Sondertilgung vs. ETF-Sparplan</span>
        </span>
      </CollapsibleCardHeader>
      <CollapsibleCardContent>
        <p className="text-sm text-muted-foreground">
          Vergleich zwischen garantierter Zinsersparnis durch Sondertilgung und einer ETF-Anlage nach
          Abgeltungsteuer (26,375 % inkl. SolZ) und 30 % Teilfreistellung.
        </p>
        <SondertilgungForm state={state} ids={ids} onChange={handleFieldChange} />
        <SondertilgungResults result={result} horizonYears={state.horizonYears} />
      </CollapsibleCardContent>
    </CollapsibleCard>
  )
}
