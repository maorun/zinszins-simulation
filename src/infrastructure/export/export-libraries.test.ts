import { describe, it, expect } from 'vitest'
import { exportSavingsDataToPDF, exportWithdrawalDataToPDF, exportAllDataToPDF } from './pdf-export'
import { generateSavingsExcelWithFormulas, generateWithdrawalExcelWithFormulas } from './excel-export'
import type { ExportData, SavingsData } from './data-export'
import type { SimulationContextState } from '~/contexts/SimulationContext'

// This test runs with the real jspdf and @e965/xlsx libraries (no vi.mock).
// It proves that the dynamic import() loads both libraries and that the functions return data.
const context = {
  startEnd: [2023, 2040],
  endOfLife: 2060,
  rendite: 5,
  steuerlast: 26.375,
  teilfreistellungsquote: 30,
  freibetragPerYear: { 2023: 1000 },
  sparplan: [],
} as unknown as SimulationContextState

const savingsData: SavingsData = {
  sparplanElements: [
    {
      start: new Date('2023-01-01'),
      type: 'sparplan' as const,
      einzahlung: 2000,
      simulation: {
        2023: {
          startkapital: 0,
          zinsen: 100,
          endkapital: 2100,
          bezahlteSteuer: 10,
          genutzterFreibetrag: 0,
          vorabpauschale: 0,
          vorabpauschaleAccumulated: 0,
        },
      },
    },
  ],
} as unknown as SavingsData

const withdrawalData = {
  2041: {
    startkapital: 100000,
    entnahme: 4000,
    endkapital: 100800,
    bezahlteSteuer: 200,
    genutzterFreibetrag: 0,
    zinsen: 5000,
  },
} as unknown as NonNullable<ExportData['withdrawalData']>

const withdrawalExcelData = {
  strategy: '4% Regel',
  startingCapital: 500000,
  withdrawalFrequency: 'yearly' as const,
  years: [{ year: 2040, startingCapital: 500000, withdrawal: 20000, returns: 24000, tax: 1000, endingCapital: 503000 }],
}

// The jsdom Blob has no arrayBuffer() method, so read the bytes with a FileReader.
function readText(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error)
    reader.readAsText(blob)
  })
}

async function expectPdf(blob: Blob): Promise<void> {
  expect(blob).toBeInstanceOf(Blob)
  expect(blob.type).toBe('application/pdf')
  const header = await readText(blob.slice(0, 5))
  expect(header).toBe('%PDF-')
}

describe('export with the real libraries', () => {
  it('returns a PDF blob for the savings phase', async () => {
    await expectPdf(await exportSavingsDataToPDF({ savingsData, context }))
  })

  it('returns a PDF blob for the withdrawal phase', async () => {
    await expectPdf(await exportWithdrawalDataToPDF({ withdrawalData, context }))
  })

  it('returns a PDF blob for all data', async () => {
    await expectPdf(await exportAllDataToPDF({ savingsData, withdrawalData, context }))
  })

  it('returns an Excel workbook for the savings phase', async () => {
    const workbook = await generateSavingsExcelWithFormulas(savingsData, context)

    expect(workbook.SheetNames).toEqual(['Übersicht', 'Sparpläne'])
    expect(Object.keys(workbook.Sheets['Sparpläne']).length).toBeGreaterThan(0)
  })

  it('returns an Excel workbook for the withdrawal phase', async () => {
    const workbook = await generateWithdrawalExcelWithFormulas(withdrawalExcelData, context)

    expect(workbook.SheetNames).toEqual(['Übersicht', 'Jahres-Aufschlüsselung'])
  })
})
