import { useState } from 'react'
import { Download, FileSpreadsheet, FileText } from 'lucide-react'
import { CollapsibleCard, CollapsibleCardContent, CollapsibleCardHeader } from '~/components/ui/collapsible-card'
import { Button } from '~/components/ui/button'
import { Label } from '~/components/ui/label'
import {
  downloadBatchScenariosCsv,
  downloadBatchScenariosExcel,
  type BatchExportScenario,
} from '~/infrastructure/export/batch-export'
import { formatCurrency } from '~/utils/currency'

export interface BatchScenarioExportCardProps {
  scenarios?: BatchExportScenario[]
  defaultOpen?: boolean
}

function getScenarioKey(scenario: BatchExportScenario, index: number): string {
  return scenario.id ?? `${scenario.name}-${index}`
}

interface ScenarioCheckboxListProps {
  scenarios: BatchExportScenario[]
  selectedKeys: string[]
  onToggle: (key: string) => void
}

function ScenarioCheckboxList({ scenarios, selectedKeys, onToggle }: ScenarioCheckboxListProps) {
  return (
    <div className="space-y-2">
      {scenarios.map((scenario, index) => {
        const key = getScenarioKey(scenario, index)
        const checkboxId = `batch-scenario-${key}`
        const isChecked = selectedKeys.includes(key)

        return (
          <div
            key={key}
            className="flex items-center justify-between gap-3 rounded-md border border-border bg-background/60 p-2.5 dark:border-gray-700 dark:bg-gray-900/40"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <input
                type="checkbox"
                id={checkboxId}
                checked={isChecked}
                onChange={() => onToggle(key)}
                className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500 dark:border-gray-600 dark:bg-gray-800"
              />
              <Label htmlFor={checkboxId} className="cursor-pointer truncate font-medium text-foreground">
                {scenario.name}
              </Label>
            </div>
            <span className="shrink-0 text-xs text-muted-foreground">
              {formatCurrency(scenario.terminalWealth)} · {scenario.returnPercent.toFixed(1).replace('.', ',')}% p.a.
            </span>
          </div>
        )
      })}
    </div>
  )
}

interface BatchExportActionsProps {
  selectedCount: number
  isExporting: boolean
  onExportCsv: () => void
  onExportExcel: () => void
}

function BatchExportActions({ selectedCount, isExporting, onExportCsv, onExportExcel }: BatchExportActionsProps) {
  const isDisabled = selectedCount === 0 || isExporting

  return (
    <div className="flex flex-col gap-2 sm:flex-row">
      <Button type="button" variant="outline" size="sm" onClick={onExportCsv} disabled={isDisabled}>
        <FileText className="mr-1.5 h-4 w-4" />
        Als CSV exportieren ({selectedCount})
      </Button>
      <Button type="button" variant="default" size="sm" onClick={onExportExcel} disabled={isDisabled}>
        <FileSpreadsheet className="mr-1.5 h-4 w-4" />
        {isExporting ? 'Exportiere Excel...' : `Als Excel exportieren (${selectedCount})`}
      </Button>
    </div>
  )
}

function useBatchScenarioExport(scenarios: BatchExportScenario[]) {
  const allKeys = scenarios.map(getScenarioKey)
  const [selectedKeys, setSelectedKeys] = useState<string[]>(allKeys)
  const [isExporting, setIsExporting] = useState(false)
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const selectedScenarios = scenarios.filter((scenario, index) => selectedKeys.includes(getScenarioKey(scenario, index)))
  const allSelected = scenarios.length > 0 && selectedKeys.length === scenarios.length

  const toggleScenario = (key: string) => {
    setStatusMessage(null)
    setSelectedKeys(prev => (prev.includes(key) ? prev.filter(item => item !== key) : [...prev, key]))
  }

  const toggleAll = () => {
    setStatusMessage(null)
    setSelectedKeys(allSelected ? [] : allKeys)
  }

  const exportCsv = () => {
    try {
      downloadBatchScenariosCsv(selectedScenarios)
      setStatusMessage({ type: 'success', text: `${selectedScenarios.length} Szenarien als CSV exportiert.` })
    } catch (error) {
      setStatusMessage({ type: 'error', text: error instanceof Error ? error.message : 'CSV-Export fehlgeschlagen.' })
    }
  }

  const exportExcel = async () => {
    setIsExporting(true)
    setStatusMessage(null)
    try {
      await downloadBatchScenariosExcel(selectedScenarios)
      setStatusMessage({ type: 'success', text: `${selectedScenarios.length} Szenarien als Excel exportiert.` })
    } catch (error) {
      setStatusMessage({ type: 'error', text: error instanceof Error ? error.message : 'Excel-Export fehlgeschlagen.' })
    } finally {
      setIsExporting(false)
    }
  }

  return { selectedKeys, selectedScenarios, allSelected, isExporting, statusMessage, toggleScenario, toggleAll, exportCsv, exportExcel }
}

function BatchExportStatus({ statusMessage }: { statusMessage: { type: 'success' | 'error'; text: string } | null }) {
  if (!statusMessage) return null

  const className =
    statusMessage.type === 'error'
      ? 'text-sm text-red-600 dark:text-red-400'
      : 'text-sm text-emerald-700 dark:text-emerald-400'

  return (
    <p role="status" className={className}>
      {statusMessage.text}
    </p>
  )
}

export function BatchScenarioExportCard({ scenarios = [], defaultOpen = false }: BatchScenarioExportCardProps) {
  const {
    selectedKeys,
    selectedScenarios,
    allSelected,
    isExporting,
    statusMessage,
    toggleScenario,
    toggleAll,
    exportCsv,
    exportExcel,
  } = useBatchScenarioExport(scenarios)

  return (
    <CollapsibleCard defaultOpen={defaultOpen} hideId="batch-scenario-export" hideTitle="Stapel-Export (Szenarien)">
      <CollapsibleCardHeader>
        <span className="flex items-center gap-2">
          <Download className="h-4 w-4" />
          Stapel-Export (Szenarien)
        </span>
      </CollapsibleCardHeader>
      <CollapsibleCardContent>
        {scenarios.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Keine gespeicherten Szenarien vorhanden. Speichern Sie mindestens ein Szenario, um den Stapel-Export zu
            nutzen.
          </p>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm text-muted-foreground">
                Wählen Sie Szenarien für den kombinierten CSV- oder mehrseitigen Excel-Export aus.
              </p>
              <Button type="button" variant="ghost" size="sm" onClick={toggleAll}>
                {allSelected ? 'Alle abwählen' : 'Alle auswählen'}
              </Button>
            </div>
            <ScenarioCheckboxList scenarios={scenarios} selectedKeys={selectedKeys} onToggle={toggleScenario} />
            <BatchExportActions
              selectedCount={selectedScenarios.length}
              isExporting={isExporting}
              onExportCsv={exportCsv}
              onExportExcel={exportExcel}
            />
            <BatchExportStatus statusMessage={statusMessage} />
          </div>
        )}
      </CollapsibleCardContent>
    </CollapsibleCard>
  )
}
