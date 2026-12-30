import { useMemo, useState } from 'react'
import { Scale, TrendingDown, TrendingUp } from 'lucide-react'
import {
  CollapsibleCard,
  CollapsibleCardContent,
  CollapsibleCardHeader,
} from '../../components/ui/collapsible-card'
import { Input } from '../../components/ui/input'
import { Label } from '../../components/ui/label'
import { formatCurrency, formatPercentage } from '../../utils/currency'
import { generateFormId } from '../../utils/unique-id'
import {
  compareBrokerFees,
  getDefaultFeeComparisonInput,
  type BrokerFeeProfile,
  type CustodyFeeType,
  type FeeComparisonInput,
  type OrderFeeType,
  type ProfileSimulationResult,
} from '@domain/fee-comparison'

interface FeeComparisonCardProps {
  defaultOpen?: boolean
}

interface NumberFieldProps {
  id: string
  label: string
  value: number
  step?: string
  min?: string
  onChange: (value: number) => void
}

function NumberField({ id, label, value, step = '1', min = '0', onChange }: NumberFieldProps) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-xs font-medium">
        {label}
      </Label>
      <Input
        id={id}
        type="number"
        min={min}
        step={step}
        value={value}
        onChange={e => onChange(parseFloat(e.target.value) || 0)}
      />
    </div>
  )
}

interface HorizonInputsProps {
  input: FeeComparisonInput
  onChange: (updated: FeeComparisonInput) => void
}

function HorizonInputs({ input, onChange }: HorizonInputsProps) {
  const initialId = useMemo(() => generateFormId('fee-comp', 'initial'), [])
  const monthlyId = useMemo(() => generateFormId('fee-comp', 'monthly'), [])
  const yearsId = useMemo(() => generateFormId('fee-comp', 'years'), [])
  const returnId = useMemo(() => generateFormId('fee-comp', 'return'), [])

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
      <NumberField
        id={initialId}
        label="Anfangskapital (€)"
        value={input.initialCapital}
        step="500"
        onChange={val => onChange({ ...input, initialCapital: Math.max(0, val) })}
      />
      <NumberField
        id={monthlyId}
        label="Sparrate (€/Monat)"
        value={input.monthlySavingsRate}
        step="50"
        onChange={val => onChange({ ...input, monthlySavingsRate: Math.max(0, val) })}
      />
      <NumberField
        id={yearsId}
        label="Anlagehorizont (Jahre)"
        value={input.years}
        min="1"
        onChange={val => onChange({ ...input, years: Math.max(1, Math.round(val)) })}
      />
      <NumberField
        id={returnId}
        label="Bruttorendite (% p.a.)"
        value={input.grossReturnPercent}
        step="0.1"
        onChange={val => onChange({ ...input, grossReturnPercent: val })}
      />
    </div>
  )
}

interface ProfileFeeEditorProps {
  prefix: string
  title: string
  profile: BrokerFeeProfile
  onChange: (updated: BrokerFeeProfile) => void
}

function CustodyFeeSelector({
  prefix,
  profile,
  onChange,
}: {
  prefix: string
  profile: BrokerFeeProfile
  onChange: (updated: BrokerFeeProfile) => void
}) {
  const typeId = useMemo(() => generateFormId(prefix, 'custody-type'), [prefix])
  const valueId = useMemo(() => generateFormId(prefix, 'custody-value'), [prefix])

  const handleTypeChange = (type: CustodyFeeType) => {
    onChange({ ...profile, custodyFee: { ...profile.custodyFee, type } })
  }

  return (
    <div className="grid grid-cols-2 gap-2">
      <div className="space-y-1.5">
        <Label htmlFor={typeId} className="text-xs font-medium">
          Depotgebühr-Art
        </Label>
        <select
          id={typeId}
          value={profile.custodyFee.type}
          onChange={e => handleTypeChange(e.target.value === 'percentage' ? 'percentage' : 'fixed')}
          className="h-9 w-full rounded-md border border-input bg-background px-2 text-xs"
        >
          <option value="fixed">Fest (€/Jahr)</option>
          <option value="percentage">Prozent (% p.a.)</option>
        </select>
      </div>
      <NumberField
        id={valueId}
        label={profile.custodyFee.type === 'fixed' ? 'Depotgebühr (€/Jahr)' : 'Depotgebühr (% p.a.)'}
        value={profile.custodyFee.value}
        step="0.05"
        onChange={val => onChange({ ...profile, custodyFee: { ...profile.custodyFee, value: Math.max(0, val) } })}
      />
    </div>
  )
}

function OrderFeeBounds({
  prefix,
  profile,
  onChange,
}: {
  prefix: string
  profile: BrokerFeeProfile
  onChange: (updated: BrokerFeeProfile) => void
}) {
  const minId = useMemo(() => generateFormId(prefix, 'order-min'), [prefix])
  const maxId = useMemo(() => generateFormId(prefix, 'order-max'), [prefix])

  return (
    <div className="grid grid-cols-2 gap-2">
      <NumberField
        id={minId}
        label="Min. Ordergebühr (€)"
        value={profile.orderFee.minEuro ?? 0}
        step="0.5"
        onChange={val => onChange({ ...profile, orderFee: { ...profile.orderFee, minEuro: Math.max(0, val) } })}
      />
      <NumberField
        id={maxId}
        label="Max. Ordergebühr (€)"
        value={profile.orderFee.maxEuro ?? 50}
        step="1"
        onChange={val => onChange({ ...profile, orderFee: { ...profile.orderFee, maxEuro: Math.max(0, val) } })}
      />
    </div>
  )
}

function OrderFeeSelector({
  prefix,
  profile,
  onChange,
}: {
  prefix: string
  profile: BrokerFeeProfile
  onChange: (updated: BrokerFeeProfile) => void
}) {
  const typeId = useMemo(() => generateFormId(prefix, 'order-type'), [prefix])
  const valueId = useMemo(() => generateFormId(prefix, 'order-value'), [prefix])

  const handleTypeChange = (type: OrderFeeType) => {
    onChange({ ...profile, orderFee: { ...profile.orderFee, type } })
  }

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1.5">
          <Label htmlFor={typeId} className="text-xs font-medium">
            Ordergebühr-Art
          </Label>
          <select
            id={typeId}
            value={profile.orderFee.type}
            onChange={e => handleTypeChange(e.target.value === 'percentage' ? 'percentage' : 'fixed')}
            className="h-9 w-full rounded-md border border-input bg-background px-2 text-xs"
          >
            <option value="fixed">Fest (€/Order)</option>
            <option value="percentage">Prozent (%)</option>
          </select>
        </div>
        <NumberField
          id={valueId}
          label={profile.orderFee.type === 'fixed' ? 'Ordergebühr (€)' : 'Ordergebühr (%)'}
          value={profile.orderFee.value}
          step="0.1"
          onChange={val => onChange({ ...profile, orderFee: { ...profile.orderFee, value: Math.max(0, val) } })}
        />
      </div>
      {profile.orderFee.type === 'percentage' && (
        <OrderFeeBounds prefix={prefix} profile={profile} onChange={onChange} />
      )}
    </div>
  )
}

function ProfileFeeEditor({ prefix, title, profile, onChange }: ProfileFeeEditorProps) {
  const terId = useMemo(() => generateFormId(prefix, 'ter'), [prefix])

  return (
    <div className="rounded-lg border p-3 space-y-3 bg-muted/20">
      <h4 className="font-medium text-sm">{title}</h4>
      <NumberField
        id={terId}
        label="TER (% p.a.)"
        value={profile.terPercent}
        step="0.05"
        onChange={val => onChange({ ...profile, terPercent: Math.max(0, val) })}
      />
      <CustodyFeeSelector prefix={prefix} profile={profile} onChange={onChange} />
      <OrderFeeSelector prefix={prefix} profile={profile} onChange={onChange} />
    </div>
  )
}

function ProfileResultCard({
  result,
  accentClass,
}: {
  result: ProfileSimulationResult
  accentClass: string
}) {
  return (
    <div className={`rounded-lg border p-3 space-y-2 ${accentClass}`}>
      <h4 className="font-semibold text-sm">{result.profileName}</h4>
      <div className="space-y-1 text-xs">
        <div className="flex justify-between">
          <span className="text-muted-foreground">Brutto-Endvermögen:</span>
          <span>{formatCurrency(result.grossTerminalWealth)}</span>
        </div>
        <div className="flex justify-between font-semibold text-sm">
          <span>Netto-Endvermögen:</span>
          <span>{formatCurrency(result.netTerminalWealth)}</span>
        </div>
        <div className="flex justify-between border-t pt-1">
          <span className="text-muted-foreground">Gebühren gesamt:</span>
          <span className="font-medium">{formatCurrency(result.totalFeesPaid)}</span>
        </div>
        <div className="flex justify-between text-muted-foreground">
          <span>davon TER / Depot / Order:</span>
          <span>
            {formatCurrency(result.totalTerFees)} / {formatCurrency(result.totalCustodyFees)} /{' '}
            {formatCurrency(result.totalOrderFees)}
          </span>
        </div>
        <div className="flex justify-between text-red-700 font-medium border-t pt-1">
          <span>Gebühren-Drag (inkl. Zinseszins):</span>
          <span>
            {formatCurrency(result.feeDragEuro)} ({formatPercentage(result.feeDragPercent)})
          </span>
        </div>
      </div>
    </div>
  )
}

function ComparisonDeltaBanner({
  netWealthDifferenceEuro,
  netWealthDifferencePercent,
  feeSavingsEuro,
}: {
  netWealthDifferenceEuro: number
  netWealthDifferencePercent: number
  feeSavingsEuro: number
}) {
  const isAdvantage = netWealthDifferenceEuro >= 0
  return (
    <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-emerald-950 space-y-1">
      <div className="flex items-center gap-2 font-semibold text-sm">
        {isAdvantage ? <TrendingUp className="h-4 w-4 text-emerald-700" /> : <TrendingDown className="h-4 w-4" />}
        <span>Netto-Vermögensvorteil ETF-Basis: {formatCurrency(netWealthDifferenceEuro)}</span>
      </div>
      <div className="text-xs text-emerald-900 flex flex-wrap gap-x-4 gap-y-1">
        <span>Relativer Vorteil: {formatPercentage(netWealthDifferencePercent)}</span>
        <span>Direkte Gebührenersparnis: {formatCurrency(feeSavingsEuro)}</span>
      </div>
    </div>
  )
}

export function FeeComparisonCard({ defaultOpen = true }: FeeComparisonCardProps) {
  const [input, setInput] = useState<FeeComparisonInput>(() => getDefaultFeeComparisonInput())

  const result = useMemo(() => compareBrokerFees(input), [input])

  return (
    <CollapsibleCard defaultOpen={defaultOpen} navigationId="fee-comparison" navigationTitle="Broker- & ETF-Gebührenvergleich">
      <CollapsibleCardHeader>
        <div className="flex items-center gap-2">
          <Scale className="h-4 w-4 text-primary" />
          <span>Broker- & ETF-Gebührenvergleich</span>
        </div>
      </CollapsibleCardHeader>
      <CollapsibleCardContent>
        <p className="text-xs text-muted-foreground">
          Vergleichen Sie laufende Fondskosten (TER), Depotgebühren und Ordergebühren über Ihren gesamten Sparzeitraum.
        </p>

        <HorizonInputs input={input} onChange={setInput} />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <ProfileFeeEditor
            prefix="high-fee"
            title={input.highFeeProfile.name}
            profile={input.highFeeProfile}
            onChange={highFeeProfile => setInput({ ...input, highFeeProfile })}
          />
          <ProfileFeeEditor
            prefix="low-cost"
            title={input.lowCostBaseline.name}
            profile={input.lowCostBaseline}
            onChange={lowCostBaseline => setInput({ ...input, lowCostBaseline })}
          />
        </div>

        <ComparisonDeltaBanner
          netWealthDifferenceEuro={result.netWealthDifferenceEuro}
          netWealthDifferencePercent={result.netWealthDifferencePercent}
          feeSavingsEuro={result.feeSavingsEuro}
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <ProfileResultCard result={result.highFee} accentClass="bg-red-50/40 border-red-200" />
          <ProfileResultCard result={result.lowCost} accentClass="bg-emerald-50/40 border-emerald-200" />
        </div>
      </CollapsibleCardContent>
    </CollapsibleCard>
  )
}
