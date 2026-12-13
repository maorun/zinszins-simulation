/**
 * Cash Flow Statement
 * Yearly table and chart of the money flows: deposits, gains, taxes,
 * withdrawals and other income. Years with a negative balance are marked.
 */

import { useId, useMemo } from 'react'
import { Bar } from 'react-chartjs-2'
import type { ChartData, ChartOptions, TooltipItem } from 'chart.js'
import { formatCurrency } from '../../../utils/currency'
import type { CashFlowYear } from '../../../utils/cash-flow'
import { prepareCashFlowChartData } from '../../../utils/chart-data-preparation'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../../../components/ui/table'
import '../../../utils/chart-setup'

interface CashFlowStatementProps {
  statement: CashFlowYear[]
  className?: string
}

/** Colors of the categories, used in the chart and in the table header */
const CASH_FLOW_COLORS = {
  einzahlungen: 'rgba(59, 130, 246, 0.8)', // Blue
  ertraege: 'rgba(16, 185, 129, 0.8)', // Green
  steuern: 'rgba(239, 68, 68, 0.8)', // Red
  entnahmen: 'rgba(245, 158, 11, 0.8)', // Amber
  sonstigeEinnahmen: 'rgba(139, 92, 246, 0.8)', // Violet
  kumuliert: 'rgba(31, 41, 55, 1)', // Dark grey
} as const

const SHORTFALL_LABEL = 'Fehlbetrag'

function createChartData(statement: CashFlowYear[]): ChartData<'bar' | 'line'> {
  const points = prepareCashFlowChartData(statement)
  const bar = (label: string, key: keyof typeof CASH_FLOW_COLORS, data: number[], stack = 'flows') => ({
    type: 'bar' as const,
    label,
    data,
    backgroundColor: CASH_FLOW_COLORS[key],
    stack,
  })

  return {
    labels: points.map(p => p.year.toString()),
    datasets: [
      bar('Einzahlungen', 'einzahlungen', points.map(p => p.einzahlungen)),
      bar('Erträge', 'ertraege', points.map(p => p.ertraege)),
      bar('Steuern', 'steuern', points.map(p => p.steuern)),
      bar('Entnahmen', 'entnahmen', points.map(p => p.entnahmen)),
      bar('Sonstige Einnahmen', 'sonstigeEinnahmen', points.map(p => p.sonstigeEinnahmen), 'external'),
      {
        type: 'line' as const,
        label: 'Kumuliert',
        data: points.map(p => p.kumuliert),
        borderColor: CASH_FLOW_COLORS.kumuliert,
        backgroundColor: CASH_FLOW_COLORS.kumuliert,
        // Mark the years with a negative balance with a red point
        pointBackgroundColor: points.map(p => (p.isShortfall ? 'rgb(220, 38, 38)' : CASH_FLOW_COLORS.kumuliert)),
        pointRadius: points.map(p => (p.isShortfall ? 6 : 3)),
        yAxisID: 'y',
      },
    ],
  } as ChartData<'bar' | 'line'>
}

function createChartOptions(): ChartOptions<'bar'> {
  return {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: { display: true, position: 'top' },
      tooltip: {
        callbacks: {
          label: (context: TooltipItem<'bar'>) =>
            `${context.dataset.label ?? ''}: ${formatCurrency(context.parsed.y ?? 0)}`,
        },
      },
    },
    scales: {
      x: { stacked: true, title: { display: true, text: 'Jahr' }, grid: { display: false } },
      y: { stacked: true, title: { display: true, text: 'Betrag (nominal)' } },
    },
  }
}

function ShortfallBadge() {
  return (
    <span
      data-testid="cash-flow-shortfall"
      className="inline-flex items-center rounded bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-700"
    >
      ⚠ {SHORTFALL_LABEL}
    </span>
  )
}

function CashFlowTable({ statement }: { statement: CashFlowYear[] }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Jahr</TableHead>
          <TableHead className="text-right">Einzahlungen</TableHead>
          <TableHead className="text-right">Erträge</TableHead>
          <TableHead className="text-right">Steuern</TableHead>
          <TableHead className="text-right">Entnahmen</TableHead>
          <TableHead className="text-right">Sonstige Einnahmen</TableHead>
          <TableHead className="text-right">Saldo</TableHead>
          <TableHead className="text-right">Kumuliert</TableHead>
          <TableHead>Hinweis</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {statement.map(entry => (
          <TableRow
            key={entry.year}
            data-testid={`cash-flow-row-${entry.year}`}
            className={entry.isShortfall ? 'bg-red-50' : undefined}
          >
            <TableCell className="font-medium">{entry.year}</TableCell>
            <TableCell className="text-right text-blue-600">{formatCurrency(entry.einzahlungen)}</TableCell>
            <TableCell className="text-right text-emerald-600">{formatCurrency(entry.ertraege)}</TableCell>
            <TableCell className="text-right text-red-600">{formatCurrency(entry.steuern)}</TableCell>
            <TableCell className="text-right text-amber-600">{formatCurrency(entry.entnahmen)}</TableCell>
            <TableCell className="text-right text-violet-600">{formatCurrency(entry.sonstigeEinnahmen)}</TableCell>
            <TableCell className="text-right font-semibold">{formatCurrency(entry.saldo)}</TableCell>
            <TableCell className="text-right">{formatCurrency(entry.kumuliert)}</TableCell>
            <TableCell>{entry.isShortfall && <ShortfallBadge />}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

/**
 * Main Cash Flow Statement component
 */
export function CashFlowStatement({ statement, className = '' }: CashFlowStatementProps) {
  const chartId = `cash-flow-chart-${useId()}`
  const chartData = useMemo(() => createChartData(statement), [statement])
  const chartOptions = useMemo(() => createChartOptions(), [])
  const shortfallCount = statement.filter(entry => entry.isShortfall).length

  if (statement.length === 0) {
    return (
      <p className={`text-sm text-muted-foreground ${className}`}>
        Keine Daten verfügbar. Führen Sie zuerst eine Simulation durch.
      </p>
    )
  }

  return (
    <div className={className}>
      <div className="mb-4">
        <h3 className="text-lg font-semibold">Kapitalflussrechnung</h3>
        <p className="text-sm text-muted-foreground">
          Jährliche Geldflüsse: Einzahlungen, Erträge, Steuern, Entnahmen und sonstige Einnahmen. Alle Beträge sind
          nominal. Der Saldo ist die Veränderung des Kapitals im Jahr.
        </p>
        {shortfallCount > 0 && (
          <p role="alert" className="mt-2 text-sm font-medium text-red-700">
            ⚠ {shortfallCount} {shortfallCount === 1 ? 'Jahr hat' : 'Jahre haben'} einen negativen Saldo.
          </p>
        )}
      </div>
      <div style={{ height: '400px' }}>
        <Bar id={chartId} data={chartData as ChartData<'bar'>} options={chartOptions} />
      </div>
      <div className="mt-4">
        <CashFlowTable statement={statement} />
      </div>
      <p className="text-xs text-muted-foreground mt-2">
        Sonstige Einnahmen (gesetzliche Rente, andere Einkünfte) fließen außerhalb des Depots und gehören nicht
        zum Saldo.
      </p>
    </div>
  )
}
