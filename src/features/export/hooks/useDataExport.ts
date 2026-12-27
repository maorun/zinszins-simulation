import { useCallback, useState } from 'react'
import { useSimulationStore } from '~/state'
import type { SimulationContextState } from '~/contexts/SimulationContext'
import { runPlan } from '@domain/engine/run-plan'
import { createFallbackWithdrawalConfiguration } from '@domain/engine/withdrawal-params'
import { mapSimulationContextToConfig } from '~/utils/config-mappers'
import { logError } from '~/utils/logger'
import {
  exportSavingsDataToCSV,
  exportWithdrawalDataToCSV,
  exportDataToMarkdown,
  generateCalculationExplanations,
  downloadTextAsFile,
  copyTextToClipboard,
  type ExportData,
  type SavingsData,
} from '~/infrastructure/export/data-export'
import {
  exportSavingsDataToExcel,
  exportWithdrawalDataToExcel,
  exportCompleteDataToExcel,
} from '~/infrastructure/export/excel-export'
import {
  exportSavingsDataToPDF,
  exportWithdrawalDataToPDF,
  exportAllDataToPDF,
  downloadPDFBlob,
} from '~/infrastructure/export/pdf-export'
import { EXPORT_ERRORS } from '~/utils/error-messages'

export interface DataExportState {
  isExporting: boolean
  lastExportResult: 'success' | 'error' | null
  exportType: 'csv' | 'markdown' | 'clipboard' | 'excel' | 'pdf' | null
}

/**
 * Calculate the withdrawal with the engine, with the same configuration as the screen.
 * Without a withdrawal form value, the 4 % rule with 5 % return and the global end year applies.
 */
function generateWithdrawalFromConfig(elements: SavingsData['sparplanElements'], context: SimulationContextState) {
  const config = mapSimulationContextToConfig(context)
  const hasFormValue = Boolean(context.withdrawalConfig?.formValue)
  const planConfig = hasFormValue
    ? config
    : {
        ...config,
        withdrawal: createFallbackWithdrawalConfiguration(5),
        endOfLife: context.startEnd[1],
      }

  return runPlan(planConfig, { simulatedElements: elements }).withdrawal ?? undefined
}

/**
 * Helper function to get or generate withdrawal data for export
 */
function getWithdrawalDataForExport(savingsData: SavingsData | undefined, context: SimulationContextState) {
  // Return existing results if available
  if (context.withdrawalResults) {
    return context.withdrawalResults
  }

  // Generate withdrawal data from the withdrawal config, or with the default strategy
  if (savingsData?.sparplanElements && context.withdrawalConfig) {
    return generateWithdrawalFromConfig(savingsData.sparplanElements, context)
  }

  return undefined
}

/**
 * Helper function to validate export data availability
 */
function validateExportData(
  savingsData: SavingsData | undefined,
  withdrawalData: ExportData['withdrawalData'] | undefined,
  context: SimulationContextState,
) {
  if (!savingsData?.sparplanElements && !withdrawalData && !context.withdrawalConfig?.formValue) {
    throw new Error(EXPORT_ERRORS.NO_SIMULATION_DATA)
  }
}

/**
 * Helper to check if separator should be added between phases
 */
function shouldAddPhaseSeparator(hasSavings: boolean, hasWithdrawal: boolean): boolean {
  return hasSavings && hasWithdrawal
}

/**
 * Helper function to build combined CSV content
 */
function buildCombinedCSVContent(
  savingsData: SavingsData | undefined,
  withdrawalData: ExportData['withdrawalData'] | undefined,
  context: SimulationContextState,
): string {
  const parts: string[] = []
  const hasSavings = Boolean(savingsData?.sparplanElements)
  const hasWithdrawal = Boolean(withdrawalData || context.withdrawalConfig?.formValue)

  // Export savings phase if available
  if (hasSavings) {
    const exportData: ExportData = { savingsData, context }
    parts.push(exportSavingsDataToCSV(exportData))
  }

  // Add separator between phases
  if (shouldAddPhaseSeparator(hasSavings, hasWithdrawal)) {
    parts.push('\n\n# ========================================\n')
  }

  // Export withdrawal phase if available
  if (withdrawalData) {
    const exportData: ExportData = { withdrawalData, context }
    parts.push(exportWithdrawalDataToCSV(exportData))
  }

  return parts.join('\n')
}

/**
 * Helper to check data availability
 */
function checkDataAvailability(context: SimulationContextState) {
  return {
    hasSavingsData: (context.simulationData?.sparplanElements?.length ?? 0) > 0,
    hasWithdrawalData: context.withdrawalResults && Object.keys(context.withdrawalResults).length > 0,
    hasWithdrawalConfig: Boolean(context.withdrawalConfig?.formValue),
  }
}

/**
 * Helper to calculate savings phase filename
 */
function getSavingsPhaseFilename(context: SimulationContextState): string {
  const currentYear = new Date().getFullYear()
  const savingsStartYear = Math.min(
    currentYear,
    ...context.sparplanElemente.map(plan => new Date(plan.start).getFullYear()),
  )
  const savingsEndYear = context.startEnd[0] // End of savings phase = start of withdrawal
  const dateStr = new Date().toISOString().slice(0, 10)
  return `sparphase_${savingsStartYear}-${savingsEndYear}_${dateStr}.csv`
}

/**
 * Export savings data to CSV
 */
async function performSavingsCSVExport(context: SimulationContextState, updateState: StateUpdater): Promise<boolean> {
  setExportingStateHelper(updateState, 'csv')

  try {
    // Ensure we have savings data available
    if (!context.simulationData?.sparplanElements) {
      throw new Error(EXPORT_ERRORS.NO_SAVINGS_DATA_WITH_INSTRUCTION)
    }

    const exportData: ExportData = {
      savingsData: context.simulationData,
      context,
    }

    const csvContent = exportSavingsDataToCSV(exportData)
    const filename = getSavingsPhaseFilename(context)

    downloadTextAsFile(csvContent, filename, 'text/csv;charset=utf-8')
    setResultStateHelper(updateState, true, 'csv')
    return true
  } catch (error) {
    logError('Failed to export savings data as CSV:', 'useDataExport', error instanceof Error ? error : undefined)
    setResultStateHelper(updateState, false, 'csv')
    return false
  }
}

/**
 * Helper to generate withdrawal data from the simulated savings elements
 */
function generateWithdrawalDataFromConfig(context: SimulationContextState) {
  if (!context.withdrawalConfig?.formValue || !context.simulationData?.sparplanElements) {
    return null
  }

  return generateWithdrawalFromConfig(context.simulationData.sparplanElements, context) ?? null
}

/**
 * Helper to generate withdrawal data with default strategy
 */
function generateWithdrawalDataWithDefault(context: SimulationContextState) {
  if (!context.simulationData?.sparplanElements || !context.withdrawalConfig) {
    return null
  }

  return generateWithdrawalFromConfig(context.simulationData.sparplanElements, context) ?? null
}

/**
 * Helper to get or generate withdrawal data for export
 */
function getWithdrawalDataHelper(context: SimulationContextState) {
  // Return existing withdrawal results if available
  if (context.withdrawalResults) {
    return context.withdrawalResults
  }

  // Try to generate from config
  const dataFromConfig = generateWithdrawalDataFromConfig(context)
  if (dataFromConfig) {
    return dataFromConfig
  }

  // Fallback to default strategy
  return generateWithdrawalDataWithDefault(context)
}

/**
 * Export withdrawal data to CSV
 */
async function performWithdrawalCSVExport(
  context: SimulationContextState,
  updateState: StateUpdater,
): Promise<boolean> {
  setExportingStateHelper(updateState, 'csv')

  try {
    const withdrawalData = getWithdrawalDataHelper(context)

    if (!withdrawalData) {
      throw new Error(EXPORT_ERRORS.NO_WITHDRAWAL_DATA_WITH_INSTRUCTION)
    }

    const exportData: ExportData = {
      withdrawalData,
      context,
    }

    const csvContent = exportWithdrawalDataToCSV(exportData)
    const startYear = context.startEnd[0]
    const endYear = context.endOfLife
    const dateStr = new Date().toISOString().slice(0, 10)
    const filename = `entnahmephase_${startYear}-${endYear}_${dateStr}.csv`

    downloadTextAsFile(csvContent, filename, 'text/csv;charset=utf-8')
    setResultStateHelper(updateState, true, 'csv')
    return true
  } catch (error) {
    logError('Failed to export withdrawal data as CSV:', 'useDataExport', error instanceof Error ? error : undefined)
    setResultStateHelper(updateState, false, 'csv')
    return false
  }
}

/**
 * Export all data (savings + withdrawal) to CSV
 */
async function performAllDataCSVExport(context: SimulationContextState, updateState: StateUpdater): Promise<boolean> {
  setExportingStateHelper(updateState, 'csv')

  try {
    const savingsData = context.simulationData ?? undefined
    const withdrawalData = getWithdrawalDataForExport(savingsData, context)

    validateExportData(savingsData, withdrawalData, context)

    const csvContent = buildCombinedCSVContent(savingsData, withdrawalData, context)
    const dateStr = new Date().toISOString().slice(0, 10)
    const filename = `simulation_komplett_${context.startEnd[0]}-${context.endOfLife}_${dateStr}.csv`

    downloadTextAsFile(csvContent, filename, 'text/csv;charset=utf-8')
    setResultStateHelper(updateState, true, 'csv')
    return true
  } catch (error) {
    logError('Failed to export all data as CSV:', 'useDataExport', error instanceof Error ? error : undefined)
    setResultStateHelper(updateState, false, 'csv')
    return false
  }
}

/**
 * Export data to Markdown format
 */
async function performMarkdownExport(context: SimulationContextState, updateState: StateUpdater): Promise<boolean> {
  setExportingStateHelper(updateState, 'markdown')

  try {
    const { withdrawalData, hasSavingsData, hasWithdrawalData } = prepareMarkdownExportData(context)

    const exportData: ExportData = {
      savingsData: hasSavingsData && context.simulationData ? context.simulationData : undefined,
      withdrawalData: hasWithdrawalData ? withdrawalData || undefined : undefined,
      context,
    }

    const markdownContent = exportDataToMarkdown(exportData)
    const dateStr = new Date().toISOString().slice(0, 10)
    const filename = `simulation_${context.startEnd[0]}-${context.endOfLife}_${dateStr}.md`

    downloadTextAsFile(markdownContent, filename, 'text/markdown;charset=utf-8')
    setResultStateHelper(updateState, true, 'markdown')
    return true
  } catch (error) {
    logError('Failed to export data as Markdown:', 'useDataExport', error instanceof Error ? error : undefined)
    setResultStateHelper(updateState, false, 'markdown')
    return false
  }
}

/**
 * Copy calculation explanations to clipboard
 */
async function performClipboardCopy(context: SimulationContextState, updateState: StateUpdater): Promise<boolean> {
  setExportingStateHelper(updateState, 'clipboard')

  try {
    const explanations = generateCalculationExplanations(context)
    const success = await copyTextToClipboard(explanations)
    setResultStateHelper(updateState, success, 'clipboard')
    return success
  } catch (error) {
    logError('Failed to copy calculation explanations:', 'useDataExport', error instanceof Error ? error : undefined)
    setResultStateHelper(updateState, false, 'clipboard')
    return false
  }
}

/**
 * Export savings data as Excel
 */
async function performSavingsExcelExport(context: SimulationContextState, updateState: StateUpdater): Promise<boolean> {
  setExportingStateHelper(updateState, 'excel')

  try {
    if (!context.simulationData?.sparplanElements) {
      throw new Error(EXPORT_ERRORS.NO_SAVINGS_DATA_WITH_INSTRUCTION)
    }

    await exportSavingsDataToExcel(context.simulationData, context)
    setResultStateHelper(updateState, true, 'excel')
    return true
  } catch (error) {
    logError('Failed to export savings data as Excel:', 'useDataExport', error instanceof Error ? error : undefined)
    setResultStateHelper(updateState, false, 'excel')
    return false
  }
}

/**
 * Export withdrawal data as Excel
 */
async function performWithdrawalExcelExport(context: SimulationContextState, updateState: StateUpdater): Promise<boolean> {
  setExportingStateHelper(updateState, 'excel')

  try {
    const withdrawalData = getWithdrawalDataHelper(context)

    if (!withdrawalData) {
      throw new Error(EXPORT_ERRORS.NO_WITHDRAWAL_DATA)
    }

    await exportWithdrawalDataToExcel(withdrawalData, context)
    setResultStateHelper(updateState, true, 'excel')
    return true
  } catch (error) {
    logError('Failed to export withdrawal data as Excel:', 'useDataExport', error instanceof Error ? error : undefined)
    setResultStateHelper(updateState, false, 'excel')
    return false
  }
}

/**
 * Export all data (savings + withdrawal) as Excel
 */
async function performAllDataExcelExport(context: SimulationContextState, updateState: StateUpdater): Promise<boolean> {
  setExportingStateHelper(updateState, 'excel')

  try {
    if (!context.simulationData?.sparplanElements) {
      throw new Error(EXPORT_ERRORS.NO_SAVINGS_DATA)
    }

    const withdrawalData = getWithdrawalDataHelper(context)

    if (!withdrawalData) {
      throw new Error(EXPORT_ERRORS.NO_WITHDRAWAL_DATA)
    }

    await exportCompleteDataToExcel(context.simulationData, withdrawalData, context)
    setResultStateHelper(updateState, true, 'excel')
    return true
  } catch (error) {
    logError('Failed to export all data as Excel:', 'useDataExport', error instanceof Error ? error : undefined)
    setResultStateHelper(updateState, false, 'excel')
    return false
  }
}

/**
 * Export savings data as PDF
 */
async function performSavingsPDFExport(context: SimulationContextState, updateState: StateUpdater): Promise<boolean> {
  setExportingStateHelper(updateState, 'pdf')

  try {
    if (!context.simulationData?.sparplanElements) {
      throw new Error(EXPORT_ERRORS.NO_SAVINGS_DATA_WITH_INSTRUCTION)
    }

    const exportData: ExportData = {
      savingsData: context.simulationData,
      context,
    }

    const pdfBlob = await exportSavingsDataToPDF(exportData)
    const dateStr = new Date().toISOString().slice(0, 10)
    const filename = `sparphase_${context.startEnd[0]}-${context.startEnd[1]}_${dateStr}.pdf`

    downloadPDFBlob(pdfBlob, filename)
    setResultStateHelper(updateState, true, 'pdf')
    return true
  } catch (error) {
    logError('Failed to export savings data as PDF:', 'useDataExport', error instanceof Error ? error : undefined)
    setResultStateHelper(updateState, false, 'pdf')
    return false
  }
}

/**
 * Export withdrawal data as PDF
 */
async function performWithdrawalPDFExport(context: SimulationContextState, updateState: StateUpdater): Promise<boolean> {
  setExportingStateHelper(updateState, 'pdf')

  try {
    const withdrawalData = getWithdrawalDataHelper(context)

    if (!withdrawalData) {
      throw new Error(EXPORT_ERRORS.NO_WITHDRAWAL_DATA)
    }

    const exportData: ExportData = {
      withdrawalData,
      context,
    }

    const pdfBlob = await exportWithdrawalDataToPDF(exportData)
    const startYear = context.startEnd[0]
    const endYear = context.endOfLife
    const dateStr = new Date().toISOString().slice(0, 10)
    const filename = `entnahmephase_${startYear}-${endYear}_${dateStr}.pdf`

    downloadPDFBlob(pdfBlob, filename)
    setResultStateHelper(updateState, true, 'pdf')
    return true
  } catch (error) {
    logError('Failed to export withdrawal data as PDF:', 'useDataExport', error instanceof Error ? error : undefined)
    setResultStateHelper(updateState, false, 'pdf')
    return false
  }
}

/**
 * Export all data (savings + withdrawal) as PDF
 */
async function performAllDataPDFExport(context: SimulationContextState, updateState: StateUpdater): Promise<boolean> {
  setExportingStateHelper(updateState, 'pdf')

  try {
    if (!context.simulationData?.sparplanElements) {
      throw new Error(EXPORT_ERRORS.NO_SAVINGS_DATA)
    }

    const withdrawalData = getWithdrawalDataHelper(context)

    if (!withdrawalData) {
      throw new Error(EXPORT_ERRORS.NO_WITHDRAWAL_DATA)
    }

    const exportData: ExportData = {
      savingsData: context.simulationData,
      withdrawalData,
      context,
    }

    const pdfBlob = await exportAllDataToPDF(exportData)
    const dateStr = new Date().toISOString().slice(0, 10)
    const filename = `simulation_komplett_${context.startEnd[0]}-${context.endOfLife}_${dateStr}.pdf`

    downloadPDFBlob(pdfBlob, filename)
    setResultStateHelper(updateState, true, 'pdf')
    return true
  } catch (error) {
    logError('Failed to export all data as PDF:', 'useDataExport', error instanceof Error ? error : undefined)
    setResultStateHelper(updateState, false, 'pdf')
    return false
  }
}

/**
 * Helper function to prepare data for markdown export
 */
function prepareMarkdownExportData(context: SimulationContextState) {
  const {
    hasSavingsData,
    hasWithdrawalData: initialWithdrawalData,
    hasWithdrawalConfig,
  } = checkDataAvailability(context)

  let withdrawalData = context.withdrawalResults
  let hasWithdrawalData = initialWithdrawalData

  // Generate withdrawal data if needed and possible
  if (!hasWithdrawalData && hasWithdrawalConfig && context.simulationData?.sparplanElements) {
    withdrawalData = generateWithdrawalDataFromConfig(context)
    hasWithdrawalData = true
  }

  // Validate we have some data to export
  if (!hasSavingsData && !hasWithdrawalData && !hasWithdrawalConfig) {
    throw new Error(EXPORT_ERRORS.NO_SIMULATION_DATA_WITH_INSTRUCTION)
  }

  return { withdrawalData, hasSavingsData, hasWithdrawalData }
}

/**
 * Type for state setter function
 */
type StateUpdater = (state: Partial<DataExportState>) => void

/**
 * Helper to set exporting state
 */
function setExportingStateHelper(setState: StateUpdater, exportType: 'csv' | 'markdown' | 'clipboard' | 'excel' | 'pdf') {
  setState({
    isExporting: true,
    lastExportResult: null,
    exportType,
  })
}

/**
 * Helper to set result state and schedule clearing
 */
function setResultStateHelper(
  setState: StateUpdater,
  success: boolean,
  exportType: 'csv' | 'markdown' | 'clipboard' | 'excel' | 'pdf',
) {
  setState({
    isExporting: false,
    lastExportResult: success ? 'success' : 'error',
    exportType,
  })

  // Clear result after delay
  setTimeout(() => {
    setState({ lastExportResult: null, exportType: null })
  }, 3000)
}

/**
 * Helper to create export callback with context and state
 */
function createExportCallback(
  exportFn: (context: SimulationContextState, updateState: StateUpdater) => Promise<boolean>,
  getContext: () => SimulationContextState,
  updateState: StateUpdater,
) {
  return async () => exportFn(getContext(), updateState)
}

/**
 * Create CSV export callbacks.
 * Performance optimization: useCallback prevents recreation of export functions on every render,
 * which is important as these are passed to UI components that would re-render unnecessarily.
 */
function useCSVExports(getContext: () => SimulationContextState, updateState: StateUpdater) {
  return {
    exportSavingsDataCSV: useCallback(
      () => createExportCallback(performSavingsCSVExport, getContext, updateState)(),
      [getContext, updateState],
    ),
    exportWithdrawalDataCSV: useCallback(
      () => createExportCallback(performWithdrawalCSVExport, getContext, updateState)(),
      [getContext, updateState],
    ),
    exportAllDataCSV: useCallback(
      () => createExportCallback(performAllDataCSVExport, getContext, updateState)(),
      [getContext, updateState],
    ),
  }
}

/**
 * Create Excel export callbacks.
 * Performance optimization: useCallback prevents recreation of export functions on every render.
 */
function useExcelExports(getContext: () => SimulationContextState, updateState: StateUpdater) {
  return {
    exportSavingsDataExcel: useCallback(
      () => createExportCallback(performSavingsExcelExport, getContext, updateState)(),
      [getContext, updateState],
    ),
    exportWithdrawalDataExcel: useCallback(
      () => createExportCallback(performWithdrawalExcelExport, getContext, updateState)(),
      [getContext, updateState],
    ),
    exportAllDataExcel: useCallback(
      () => createExportCallback(performAllDataExcelExport, getContext, updateState)(),
      [getContext, updateState],
    ),
  }
}

/**
 * Create PDF export callbacks.
 * Performance optimization: useCallback prevents recreation of export functions on every render.
 */
function usePDFExports(getContext: () => SimulationContextState, updateState: StateUpdater) {
  return {
    exportSavingsDataPDF: useCallback(
      () => createExportCallback(performSavingsPDFExport, getContext, updateState)(),
      [getContext, updateState],
    ),
    exportWithdrawalDataPDF: useCallback(
      () => createExportCallback(performWithdrawalPDFExport, getContext, updateState)(),
      [getContext, updateState],
    ),
    exportAllDataPDF: useCallback(
      () => createExportCallback(performAllDataPDFExport, getContext, updateState)(),
      [getContext, updateState],
    ),
  }
}

/**
 * Custom hook for exporting simulation data in various formats.
 * 
 * Provides export functions for CSV, Excel, PDF, and Markdown formats, as well as
 * clipboard operations. All export functions are memoized with useCallback to prevent
 * unnecessary re-renders of consuming components.
 * 
 * @returns Object containing export functions and export state
 */
export function useDataExport() {
  const store = useSimulationStore()
  const getContext = useCallback(() => store.getState() as unknown as SimulationContextState, [store])
  const [state, setState] = useState<DataExportState>({
    isExporting: false,
    lastExportResult: null,
    exportType: null,
  })
  
  // Performance optimization: useCallback ensures setState doesn't change between renders
  const updateState = useCallback((updates: Partial<DataExportState>) => {
    setState(prev => ({ ...prev, ...updates }))
  }, [])

  const csvExports = useCSVExports(getContext, updateState)
  const excelExports = useExcelExports(getContext, updateState)
  const pdfExports = usePDFExports(getContext, updateState)

  const exportDataMarkdown = useCallback(
    () => createExportCallback(performMarkdownExport, getContext, updateState)(),
    [getContext, updateState],
  )
  const copyCalculationExplanations = useCallback(
    () => createExportCallback(performClipboardCopy, getContext, updateState)(),
    [getContext, updateState],
  )

  return { ...csvExports, ...excelExports, ...pdfExports, exportDataMarkdown, copyCalculationExplanations, ...state }
}
