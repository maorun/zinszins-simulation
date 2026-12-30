import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { ScenarioDiffCard } from './ScenarioDiffCard'
import { compareScenarioSnapshots, estimateScenarioSnapshot, getDefaultScenarioPresets } from '@domain/scenario-diff'
import { formatCurrency } from '../../utils/currency'

function normalizeSpaces(value: string): string {
  return value.replace(/\u00a0/g, ' ')
}

describe('ScenarioDiffCard', () => {
  it('renders scenario editors, outcome deltas, and parameter diffs', () => {
    render(<ScenarioDiffCard />)

    expect(screen.getByText('Szenario-Diff-Vergleich (Seite an Seite)')).toBeInTheDocument()
    expect(screen.getByText('Szenario A')).toBeInTheDocument()
    expect(screen.getByText('Szenario B')).toBeInTheDocument()
    expect(screen.getByText('Endvermögen (netto)')).toBeInTheDocument()
    expect(screen.getByText('Gesamte Steuern')).toBeInTheDocument()
    expect(screen.getByText('Netto-Entnahme / Monat')).toBeInTheDocument()
    expect(screen.getByText('Portfoliodauer')).toBeInTheDocument()
    expect(screen.getByText('Parameter-Unterschiede')).toBeInTheDocument()
    expect(screen.getAllByText('Geändert').length).toBeGreaterThanOrEqual(1)
  })

  it('displays expected terminal wealth delta for default presets', () => {
    render(<ScenarioDiffCard />)

    const presets = getDefaultScenarioPresets()
    const expected = compareScenarioSnapshots(presets[0], presets[1])
    const expectedDelta = normalizeSpaces(formatCurrency(expected.outcomeDeltas.terminalWealth.delta))

    expect(screen.getByText(new RegExp(expectedDelta.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))).toBeInTheDocument()
    expect(screen.getByText('2 Parameter geändert')).toBeInTheDocument()
  })

  it('updates parameter diffs and outcome deltas when scenario parameters change', () => {
    render(<ScenarioDiffCard />)

    const presets = getDefaultScenarioPresets()
    const savingsInputs = screen.getAllByLabelText(/Sparrate/)
    fireEvent.change(savingsInputs[1], { target: { value: '1000' } })

    const updatedB = estimateScenarioSnapshot({ ...presets[1], monthlySavings: 1000 })
    const expected = compareScenarioSnapshots(presets[0], updatedB)
    const expectedDelta = normalizeSpaces(formatCurrency(expected.outcomeDeltas.terminalWealth.delta))

    expect(screen.getByText(new RegExp(expectedDelta.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))).toBeInTheDocument()
  })

  it('shows no parameter changes when selecting identical preset for Scenario B', () => {
    render(<ScenarioDiffCard />)

    const presets = getDefaultScenarioPresets()
    const presetSelectB = screen.getByLabelText('Szenario B Vorlage')
    fireEvent.change(presetSelectB, { target: { value: presets[0].name } })

    expect(screen.getByText('Keine Parameteränderungen')).toBeInTheDocument()
    expect(screen.queryByText('Geändert')).not.toBeInTheDocument()
  })
})
