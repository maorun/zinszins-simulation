import { useMemo, useState } from 'react'
import { CollapsibleCard, CollapsibleCardContent, CollapsibleCardHeader } from '~/components/ui/collapsible-card'
import { Input } from '~/components/ui/input'
import { Label } from '~/components/ui/label'
import {
  calculateBafoegRepayment,
  createDefaultBafoegRepaymentInput,
  type BafoegRepaymentInput,
  type BafoegRepaymentResult,
} from '@domain/bafoeg-repayment'
import { formatCurrency } from '~/utils/currency'
import { useFormId } from '~/utils/unique-id'

function parseNonNegative(value: string, min = 0, max = Number.POSITIVE_INFINITY): number {
  const parsed = Number.parseFloat(value)
  if (!Number.isFinite(parsed)) return min
  return Math.min(max, Math.max(min, parsed))
}

function BafoegNumberField({
  id,
  label,
  value,
  step = 100,
  min = 0,
  max,
  onChange,
}: {
  id: string
  label: string
  value: number
  step?: number
  min?: number
  max?: number
  onChange: (val: number) => void
}) {
  return (
    <div className="space-y-1">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} type="number" min={min} max={max} step={step} value={value} onChange={(e) => onChange(parseNonNegative(e.target.value, min, max))} />
    </div>
  )
}

function BafoegForm({
  form,
  onUpdate,
}: {
  form: BafoegRepaymentInput
  onUpdate: <K extends keyof BafoegRepaymentInput>(key: K, value: BafoegRepaymentInput[K]) => void
}) {
  const debtId = useFormId('bafoeg', 'debt')
  const instId = useFormId('bafoeg', 'installment')
  const retId = useFormId('bafoeg', 'etf-return')

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <BafoegNumberField id={debtId} label="Restschuld BAföG (€)" value={form.remainingDebt} step={500} onChange={(v) => onUpdate('remainingDebt', v)} />
      <BafoegNumberField id={instId} label="Monatliche Rate (€/Monat)" value={form.monthlyInstallment} min={10} step={10} onChange={(v) => onUpdate('monthlyInstallment', v)} />
      <BafoegNumberField id={retId} label="ETF-Rendite p.a. (%)" value={Number((form.etfAnnualReturn * 100).toFixed(2))} max={15} step={0.5} onChange={(v) => onUpdate('etfAnnualReturn', v / 100)} />
    </div>
  )
}

function BafoegResults({ result }: { result: BafoegRepaymentResult }) {
  const earlyWins = result.recommendedOption === 'early_payoff'
  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-3 pt-2">
      <div className="p-3 rounded-lg bg-muted/50 border">
        <div className="text-xs text-muted-foreground">Einmal-Ablöse ({result.discountPercent.toFixed(1)} % Nachlass)</div>
        <div className="text-lg font-semibold">{formatCurrency(result.discountedPayoffAmount)}</div>
        <div className="text-xs text-muted-foreground">Ersparnis: {formatCurrency(result.discountAmount)}</div>
      </div>
      <div className={`p-3 rounded-lg border ${earlyWins ? 'bg-green-50 dark:bg-green-950/30 border-green-200 dark:border-green-800' : 'bg-muted/50'}`}>
        <div className="text-xs text-muted-foreground">Sofort ablösen + Raten in ETF</div>
        <div className="text-lg font-semibold">{formatCurrency(result.earlyPayoffNetWealth)}</div>
      </div>
      <div className={`p-3 rounded-lg border ${!earlyWins ? 'bg-green-50 dark:bg-green-950/30 border-green-200 dark:border-green-800' : 'bg-muted/50'}`}>
        <div className="text-xs text-muted-foreground">Raten zahlen + Ablöse in ETF</div>
        <div className="text-lg font-semibold">{formatCurrency(result.investLumpSumNetWealth)}</div>
      </div>
      <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800">
        <div className="text-xs text-muted-foreground">Empfehlung ({result.repaymentMonths} Mon.)</div>
        <div className="text-sm font-bold text-blue-700 dark:text-blue-300">
          {earlyWins ? 'Sofort mit Nachlass ablösen' : 'Raten laufen lassen & ETF'}
        </div>
        <div className="text-xs text-muted-foreground">
          Netto-Differenz: {formatCurrency(Math.abs(result.netAdvantageEarlyPayoff))}
        </div>
      </div>
    </div>
  )
}

export function BafoegRepaymentCard() {
  const [form, setForm] = useState<BafoegRepaymentInput>(createDefaultBafoegRepaymentInput)
  const result = useMemo(() => calculateBafoegRepayment(form), [form])

  const handleUpdate = <K extends keyof BafoegRepaymentInput>(key: K, value: BafoegRepaymentInput[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  return (
    <CollapsibleCard>
      <CollapsibleCardHeader>BAföG-Vorzeitige Rückzahlung vs. ETF (§ 18 Abs. 10 BAföG)</CollapsibleCardHeader>
      <CollapsibleCardContent>
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Vergleicht die einmalige BAföG-Rückzahlung mit gesetzlichem Nachlass (§ 18 Abs. 10 BAföG) gegen die
            Ratenzahlung bei gleichzeitiger ETF-Anlage des Ablösebetrags nach Steuern.
          </p>
          <BafoegForm form={form} onUpdate={handleUpdate} />
          <BafoegResults result={result} />
        </div>
      </CollapsibleCardContent>
    </CollapsibleCard>
  )
}
