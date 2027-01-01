import { useMemo, useState } from 'react'
import { CollapsibleCard, CollapsibleCardContent, CollapsibleCardHeader } from '~/components/ui/collapsible-card'
import { Input } from '~/components/ui/input'
import { Label } from '~/components/ui/label'
import {
  calculateBulletVsAnnuityLoan,
  createDefaultBulletVsAnnuityLoanInput,
  type BulletVsAnnuityLoanInput,
  type BulletVsAnnuityLoanResult,
} from '@domain/bullet-vs-annuity-loan'
import { formatCurrency } from '~/utils/currency'
import { useFormId } from '~/utils/unique-id'

function parseNonNegative(value: string, max = Number.POSITIVE_INFINITY): number {
  const parsed = Number.parseFloat(value)
  if (!Number.isFinite(parsed) || parsed < 0) return 0
  return Math.min(max, parsed)
}

function LoanNumberField({
  id,
  label,
  value,
  step = 1000,
  max,
  onChange,
}: {
  id: string
  label: string
  value: number
  step?: number
  max?: number
  onChange: (val: number) => void
}) {
  return (
    <div className="space-y-1">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} type="number" min={0} max={max} step={step} value={value} onChange={(e) => onChange(parseNonNegative(e.target.value, max))} />
    </div>
  )
}

function LoanForm({
  form,
  onUpdate,
}: {
  form: BulletVsAnnuityLoanInput
  onUpdate: <K extends keyof BulletVsAnnuityLoanInput>(key: K, value: BulletVsAnnuityLoanInput[K]) => void
}) {
  const amtId = useFormId('bullet-loan', 'amount')
  const annRateId = useFormId('bullet-loan', 'annuity-rate')
  const bulRateId = useFormId('bullet-loan', 'bullet-rate')
  const repId = useFormId('bullet-loan', 'repayment')
  const etfId = useFormId('bullet-loan', 'etf-return')
  const horId = useFormId('bullet-loan', 'horizon')

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      <LoanNumberField id={amtId} label="Darlehensbetrag (€)" value={form.loanAmount} step={10000} onChange={(v) => onUpdate('loanAmount', v)} />
      <LoanNumberField id={annRateId} label="Sollzins Annuität (%)" value={Number((form.annuityInterestRate * 100).toFixed(2))} step={0.1} max={15} onChange={(v) => onUpdate('annuityInterestRate', v / 100)} />
      <LoanNumberField id={bulRateId} label="Sollzins Endfällig (%)" value={Number((form.bulletInterestRate * 100).toFixed(2))} step={0.1} max={15} onChange={(v) => onUpdate('bulletInterestRate', v / 100)} />
      <LoanNumberField id={repId} label="Anfängliche Tilgung (%)" value={Number((form.initialRepaymentRate * 100).toFixed(2))} step={0.5} max={10} onChange={(v) => onUpdate('initialRepaymentRate', v / 100)} />
      <LoanNumberField id={etfId} label="ETF-Rendite p.a. (%)" value={Number((form.etfAnnualReturn * 100).toFixed(2))} step={0.5} max={15} onChange={(v) => onUpdate('etfAnnualReturn', v / 100)} />
      <LoanNumberField id={horId} label="Laufzeit (Jahre)" value={form.horizonYears} step={1} max={40} onChange={(v) => onUpdate('horizonYears', Math.max(1, v))} />
    </div>
  )
}

function LoanResults({ result }: { result: BulletVsAnnuityLoanResult }) {
  const bulletWins = result.recommendedOption === 'bullet_etf'
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2">
      <div className={`p-3 rounded-lg border ${!bulletWins ? 'bg-green-50 dark:bg-green-950/30 border-green-200 dark:border-green-800' : 'bg-muted/50'}`}>
        <div className="text-xs text-muted-foreground">Annuitätendarlehen (Restschuld)</div>
        <div className="text-lg font-semibold">{formatCurrency(result.annuityRemainingDebt)}</div>
        <div className="text-xs text-muted-foreground">Nettovermögen: {formatCurrency(result.annuityNetWealth)}</div>
      </div>
      <div className={`p-3 rounded-lg border ${bulletWins ? 'bg-green-50 dark:bg-green-950/30 border-green-200 dark:border-green-800' : 'bg-muted/50'}`}>
        <div className="text-xs text-muted-foreground">Endfällig + ETF (Netto nach Steuer)</div>
        <div className="text-lg font-semibold">{formatCurrency(result.bulletEtfAfterTax)}</div>
        <div className="text-xs text-muted-foreground">Nettovermögen: {formatCurrency(result.bulletNetWealth)}</div>
      </div>
      <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800">
        <div className="text-xs text-muted-foreground">Netto-Vorteil ({formatCurrency(result.monthlyCashflowBudget)}/Mon.)</div>
        <div className="text-sm font-bold text-blue-700 dark:text-blue-300">
          {bulletWins ? 'Endfällig + ETF' : 'Annuitätendarlehen'} (+
          {formatCurrency(Math.abs(result.netWealthDifferenceBulletMinusAnnuity))})
        </div>
      </div>
    </div>
  )
}

export function BulletVsAnnuityLoanCard() {
  const [form, setForm] = useState<BulletVsAnnuityLoanInput>(createDefaultBulletVsAnnuityLoanInput)
  const result = useMemo(() => calculateBulletVsAnnuityLoan(form), [form])

  const handleUpdate = <K extends keyof BulletVsAnnuityLoanInput>(key: K, value: BulletVsAnnuityLoanInput[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  return (
    <CollapsibleCard>
      <CollapsibleCardHeader>Annuitätendarlehen vs. Endfälliges Darlehen + ETF</CollapsibleCardHeader>
      <CollapsibleCardContent>
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Vergleicht ein klassisches Annuitätendarlehen mit einem endfälligen Darlehen plus ETF-Tilgungsaussetzung
            inklusive Abgeltungsteuer bei identischer monatlicher Belastung.
          </p>
          <LoanForm form={form} onUpdate={handleUpdate} />
          <LoanResults result={result} />
        </div>
      </CollapsibleCardContent>
    </CollapsibleCard>
  )
}
