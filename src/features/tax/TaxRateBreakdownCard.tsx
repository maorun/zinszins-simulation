import { useMemo, useState } from 'react'
import { CollapsibleCard, CollapsibleCardContent, CollapsibleCardHeader } from '~/components/ui/collapsible-card'
import { Input } from '~/components/ui/input'
import { Label } from '~/components/ui/label'
import { Button } from '~/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '~/components/ui/table'
import {
  CHURCH_TAX_RATES,
  calculateCapitalGainsTaxBreakdown,
  calculateChurchTaxRateComparison,
  type CapitalGainsTaxBreakdownResult,
  type ChurchTaxRate,
} from '@domain/tax-rate-breakdown'
import { formatCurrency } from '~/utils/currency'
import { useFormId } from '~/utils/unique-id'

interface FormState {
  grossCapitalGain: number
  teilfreistellungPercent: number
  sparerPauschbetrag: number
  churchTaxRate: ChurchTaxRate
}

const DEFAULT_FORM_STATE: FormState = {
  grossCapitalGain: 10000,
  teilfreistellungPercent: 30,
  sparerPauschbetrag: 1000,
  churchTaxRate: 0.09,
}

const CHURCH_TAX_LABELS: Record<ChurchTaxRate, string> = {
  0: '0 % (keine)',
  0.08: '8 % (BY / BW)',
  0.09: '9 % (übrige Länder)',
}

function parseNonNegative(value: string): number {
  const parsed = Number.parseFloat(value)
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0
}

function formatRatePercent(rate: number, decimals: number): string {
  return `${(rate * 100).toFixed(decimals).replace('.', ',')} %`
}

function TaxBreakdownInfoBanner() {
  return (
    <div className="text-sm text-muted-foreground bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-lg p-3">
      <p className="font-medium text-blue-900 dark:text-blue-200 mb-1">
        Aufschlüsselung der Abgeltungsteuer (§ 32d Abs. 1 EStG)
      </p>
      <p className="text-xs text-blue-800 dark:text-blue-300">
        Bei Kirchensteuerpflicht mindert sich die Abgeltungsteuer nach § 32d Abs. 1 EStG auf 25 % / (1 + 0,25 × KiSt).
        Darauf fallen 5,5 % Solidaritätszuschlag sowie 8 % bzw. 9 % Kirchensteuer an.
      </p>
    </div>
  )
}

function ChurchTaxSelector({
  selectedRate,
  onSelect,
}: {
  selectedRate: ChurchTaxRate
  onSelect: (rate: ChurchTaxRate) => void
}) {
  return (
    <div className="space-y-1.5">
      <Label>Kirchensteuersatz</Label>
      <div className="flex flex-wrap gap-2">
        {CHURCH_TAX_RATES.map(rate => (
          <Button
            key={rate}
            type="button"
            size="sm"
            variant={selectedRate === rate ? 'default' : 'outline'}
            onClick={() => onSelect(rate)}
          >
            {CHURCH_TAX_LABELS[rate]}
          </Button>
        ))}
      </div>
    </div>
  )
}

function TaxInputsGrid({
  form,
  onPatch,
}: {
  form: FormState
  onPatch: (patch: Partial<FormState>) => void
}) {
  const baseId = useFormId('tax-rate-breakdown', 'field')

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor={`${baseId}-gain`}>Kapitalertrag brutto (€)</Label>
          <Input
            id={`${baseId}-gain`}
            type="number"
            min="0"
            step="100"
            value={form.grossCapitalGain}
            onChange={e => onPatch({ grossCapitalGain: parseNonNegative(e.target.value) })}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`${baseId}-tfs`}>Teilfreistellung (%)</Label>
          <Input
            id={`${baseId}-tfs`}
            type="number"
            min="0"
            max="100"
            step="5"
            value={form.teilfreistellungPercent}
            onChange={e => onPatch({ teilfreistellungPercent: Math.min(100, parseNonNegative(e.target.value)) })}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`${baseId}-spb`}>Sparer-Pauschbetrag (€)</Label>
          <Input
            id={`${baseId}-spb`}
            type="number"
            min="0"
            step="100"
            value={form.sparerPauschbetrag}
            onChange={e => onPatch({ sparerPauschbetrag: parseNonNegative(e.target.value) })}
          />
        </div>
      </div>
      <ChurchTaxSelector selectedRate={form.churchTaxRate} onSelect={rate => onPatch({ churchTaxRate: rate })} />
    </div>
  )
}

function SelectedSummaryGrid({ result }: { result: CapitalGainsTaxBreakdownResult }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className="p-4 rounded-lg border bg-muted/40 dark:bg-slate-900/50 space-y-1.5 text-sm">
        <h4 className="font-medium mb-2">Steuerberechnung (gewählter Tarif)</h4>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Steuerpflichtiger Ertrag:</span>
          <span className="font-medium">{formatCurrency(result.taxableGain)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Abgeltungsteuer ({formatRatePercent(result.rates.abgeltungsteuerRate, 2)}):</span>
          <span className="font-medium">{formatCurrency(result.abgeltungsteuerAmount)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Solidaritätszuschlag ({formatRatePercent(result.rates.solidaritaetszuschlagRate, 3)}):</span>
          <span className="font-medium">{formatCurrency(result.solidaritaetszuschlagAmount)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Kirchensteuer ({formatRatePercent(result.rates.kirchensteuerRate, 3)}):</span>
          <span className="font-medium">{formatCurrency(result.kirchensteuerAmount)}</span>
        </div>
        <div className="flex justify-between pt-1.5 border-t border-border">
          <span className="font-medium">Gesamtsteuer ({formatRatePercent(result.rates.combinedRate, 4)}):</span>
          <span className="font-bold">{formatCurrency(result.totalTaxAmount)}</span>
        </div>
      </div>

      <div className="p-4 rounded-lg border bg-green-50 dark:bg-green-950/30 border-green-200 dark:border-green-800 space-y-2 text-sm">
        <h4 className="font-medium text-green-900 dark:text-green-200">Jährliche Optimierungspotenziale</h4>
        <div className="flex justify-between">
          <span className="text-green-800 dark:text-green-300">Nettoertrag nach Steuern:</span>
          <span className="font-bold text-green-950 dark:text-green-100">{formatCurrency(result.netCapitalGain)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-green-800 dark:text-green-300">Ersparnis durch Kirchenaustritt:</span>
          <span className="font-medium text-green-950 dark:text-green-100">{formatCurrency(result.churchTaxExitSavings)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-green-800 dark:text-green-300">Ersparnis Sparer-Pauschbetrag (genutzt):</span>
          <span className="font-medium text-green-950 dark:text-green-100">{formatCurrency(result.sparerPauschbetragSavings)}</span>
        </div>
        <div className="flex justify-between text-xs text-green-800 dark:text-green-300 pt-1 border-t border-green-200 dark:border-green-800">
          <span>Max. Ersparnis bei voller Nutzung:</span>
          <span className="font-medium">{formatCurrency(result.fullSparerPauschbetragSavings)}</span>
        </div>
      </div>
    </div>
  )
}

function RateComparisonTable({
  scenarios,
  selectedRate,
}: {
  scenarios: CapitalGainsTaxBreakdownResult[]
  selectedRate: ChurchTaxRate
}) {
  return (
    <div className="rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Kirchensteuer</TableHead>
            <TableHead className="text-right">Abgeltungsteuer</TableHead>
            <TableHead className="text-right">Soli (5,5 %)</TableHead>
            <TableHead className="text-right">KiSt-Anteil</TableHead>
            <TableHead className="text-right">Gesamtsatz</TableHead>
            <TableHead className="text-right">Steuerbetrag</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {scenarios.map((scenario) => {
            const rate = scenario.rates.churchTaxRate
            const isSelected = rate === selectedRate
            return (
              <TableRow
                key={rate}
                className={isSelected ? 'bg-muted/60 dark:bg-slate-800/70 font-medium' : undefined}
              >
                <TableCell>{CHURCH_TAX_LABELS[rate]}</TableCell>
                <TableCell className="text-right">{formatRatePercent(scenario.rates.abgeltungsteuerRate, 2)}</TableCell>
                <TableCell className="text-right">
                  {formatRatePercent(scenario.rates.solidaritaetszuschlagRate, 3)}
                </TableCell>
                <TableCell className="text-right">{formatRatePercent(scenario.rates.kirchensteuerRate, 3)}</TableCell>
                <TableCell className="text-right">{formatRatePercent(scenario.rates.combinedRate, 4)}</TableCell>
                <TableCell className="text-right">{formatCurrency(scenario.totalTaxAmount)}</TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}

export interface TaxRateBreakdownCardProps {
  defaultOpen?: boolean
}

/**
 * Interactive German capital gains tax breakdown panel showing Abgeltungsteuer,
 * Solidaritätszuschlag, and Kirchensteuer (0%, 8%, 9%) according to § 32d Abs. 1 EStG.
 */
export function TaxRateBreakdownCard({ defaultOpen = false }: TaxRateBreakdownCardProps) {
  const [form, setForm] = useState<FormState>(DEFAULT_FORM_STATE)

  const breakdown = useMemo(
    () =>
      calculateCapitalGainsTaxBreakdown({
        grossCapitalGain: form.grossCapitalGain,
        teilfreistellungPercent: form.teilfreistellungPercent,
        sparerPauschbetrag: form.sparerPauschbetrag,
        churchTaxRate: form.churchTaxRate,
      }),
    [form],
  )

  const scenarios = useMemo(
    () =>
      calculateChurchTaxRateComparison({
        grossCapitalGain: form.grossCapitalGain,
        teilfreistellungPercent: form.teilfreistellungPercent,
        sparerPauschbetrag: form.sparerPauschbetrag,
      }),
    [form.grossCapitalGain, form.teilfreistellungPercent, form.sparerPauschbetrag],
  )

  const handlePatch = (patch: Partial<FormState>) => {
    setForm(prev => ({ ...prev, ...patch }))
  }

  return (
    <CollapsibleCard defaultOpen={defaultOpen}>
      <CollapsibleCardHeader titleClassName="text-left" simplifiedPadding>
        📊 Abgeltungsteuer-, Soli- &amp; Kirchensteuer-Aufschlüsselung
      </CollapsibleCardHeader>
      <CollapsibleCardContent>
        <TaxBreakdownInfoBanner />
        <TaxInputsGrid form={form} onPatch={handlePatch} />
        <SelectedSummaryGrid result={breakdown} />
        <RateComparisonTable scenarios={scenarios} selectedRate={form.churchTaxRate} />
      </CollapsibleCardContent>
    </CollapsibleCard>
  )
}
