import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { BatchScenarioExportCard } from './BatchScenarioExportCard'
import type { BatchExportScenario } from '~/infrastructure/export/batch-export'

const mockDownloadBatchScenariosCsv = vi.fn()
const mockDownloadBatchScenariosExcel = vi.fn()

vi.mock('~/infrastructure/export/batch-export', () => ({
  downloadBatchScenariosCsv: (...args: unknown[]) => mockDownloadBatchScenariosCsv(...args),
  downloadBatchScenariosExcel: (...args: unknown[]) => mockDownloadBatchScenariosExcel(...args),
}))

const mockScenarios: BatchExportScenario[] = [
  {
    id: 's1',
    name: 'Konservativ',
    initialCapital: 10000,
    monthlySavings: 300,
    years: 20,
    returnPercent: 4.5,
    terminalWealth: 141234.56,
    totalTaxes: 12345.67,
    netWithdrawal: 4500,
  },
  {
    id: 's2',
    name: 'Wachstum',
    initialCapital: 25000,
    monthlySavings: 500,
    years: 25,
    returnPercent: 7.0,
    terminalWealth: 520000,
    totalTaxes: 68000,
    netWithdrawal: 18000,
  },
]

describe('BatchScenarioExportCard', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockDownloadBatchScenariosExcel.mockResolvedValue(undefined)
  })

  it('renders empty state when no scenarios are provided', () => {
    render(<BatchScenarioExportCard scenarios={[]} defaultOpen />)

    expect(screen.getByText(/Keine gespeicherten Szenarien vorhanden/i)).toBeInTheDocument()
  })

  it('renders scenarios selected by default and allows toggling individual selection', () => {
    render(<BatchScenarioExportCard scenarios={mockScenarios} defaultOpen />)

    const konservativCheckbox = screen.getByLabelText('Konservativ')
    const wachstumCheckbox = screen.getByLabelText('Wachstum')

    expect(konservativCheckbox).toBeChecked()
    expect(wachstumCheckbox).toBeChecked()

    fireEvent.click(konservativCheckbox)
    expect(konservativCheckbox).not.toBeChecked()
    expect(wachstumCheckbox).toBeChecked()

    expect(screen.getByRole('button', { name: /Als CSV exportieren \(1\)/i })).toBeEnabled()
    expect(screen.getByRole('button', { name: /Als Excel exportieren \(1\)/i })).toBeEnabled()
  })

  it('toggles all scenarios and disables export buttons when none are selected', () => {
    render(<BatchScenarioExportCard scenarios={mockScenarios} defaultOpen />)

    fireEvent.click(screen.getByRole('button', { name: 'Alle abwählen' }))

    expect(screen.getByLabelText('Konservativ')).not.toBeChecked()
    expect(screen.getByLabelText('Wachstum')).not.toBeChecked()
    expect(screen.getByRole('button', { name: /Als CSV exportieren \(0\)/i })).toBeDisabled()
    expect(screen.getByRole('button', { name: /Als Excel exportieren \(0\)/i })).toBeDisabled()

    fireEvent.click(screen.getByRole('button', { name: 'Alle auswählen' }))
    expect(screen.getByLabelText('Konservativ')).toBeChecked()
    expect(screen.getByLabelText('Wachstum')).toBeChecked()
  })

  it('calls downloadBatchScenariosCsv with only selected scenarios', () => {
    render(<BatchScenarioExportCard scenarios={mockScenarios} defaultOpen />)

    fireEvent.click(screen.getByLabelText('Konservativ'))
    fireEvent.click(screen.getByRole('button', { name: /Als CSV exportieren \(1\)/i }))

    expect(mockDownloadBatchScenariosCsv).toHaveBeenCalledTimes(1)
    expect(mockDownloadBatchScenariosCsv).toHaveBeenCalledWith([mockScenarios[1]])
    expect(screen.getByRole('status')).toHaveTextContent('1 Szenarien als CSV exportiert.')
  })

  it('calls downloadBatchScenariosExcel with selected scenarios', async () => {
    render(<BatchScenarioExportCard scenarios={mockScenarios} defaultOpen />)

    fireEvent.click(screen.getByRole('button', { name: /Als Excel exportieren \(2\)/i }))

    await waitFor(() => {
      expect(mockDownloadBatchScenariosExcel).toHaveBeenCalledTimes(1)
      expect(mockDownloadBatchScenariosExcel).toHaveBeenCalledWith(mockScenarios)
      expect(screen.getByRole('status')).toHaveTextContent('2 Szenarien als Excel exportiert.')
    })
  })
})
