import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import WithdrawalPhaseMonteCarloAnalysis from './WithdrawalPhaseMonteCarloAnalysis'
import { SimulationStoreContext, createInitialState, createSimulationStore } from '~/state'
import { createDefaultConfiguration } from '~/contexts/helpers/default-config'

describe('WithdrawalPhaseMonteCarloAnalysis', () => {
  it('renders the withdrawal phase Monte Carlo analysis', () => {
    const defaultConfig = createDefaultConfiguration()
    const store = createSimulationStore({
      ...createInitialState({ initialConfig: defaultConfig, extendedInitialConfig: defaultConfig, defaultConfig }),
      simulationData: { sparplanElements: [] },
      randomSeed: 123,
    })

    render(
      <SimulationStoreContext.Provider value={store}>
        <WithdrawalPhaseMonteCarloAnalysis />
      </SimulationStoreContext.Provider>,
    )

    expect(screen.getByText('📊 Monte Carlo Analyse - Entnahmephase')).toBeInTheDocument()
    expect(screen.getByText(/Durchschnittliche Rendite 5.0%, Volatilität 12.0%/)).toBeInTheDocument()
    expect(screen.getAllByText(/Worst Case \(5% Perzentil\)/).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/Best Case \(95% Perzentil\)/).length).toBeGreaterThan(0)
  })
})
