import { Profiler } from 'react'
import { act, render } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import WithdrawalPhaseMonteCarloAnalysis from './WithdrawalPhaseMonteCarloAnalysis'
import { createDefaultConfiguration } from '~/contexts/helpers/default-config'
import { SimulationStoreContext, createInitialState, createSimulationStore } from '~/state'

describe('withdrawal render isolation', () => {
  it('does not re-render WithdrawalPhaseMonteCarloAnalysis when unrelated slices change', () => {
    const defaultConfig = createDefaultConfiguration()
    const store = createSimulationStore({
      ...createInitialState({ initialConfig: defaultConfig, extendedInitialConfig: defaultConfig, defaultConfig }),
      simulationData: { sparplanElements: [] },
      randomSeed: 123,
    })
    const onRender = vi.fn()

    render(
      <SimulationStoreContext.Provider value={store}>
        <Profiler id="WithdrawalPhaseMonteCarloAnalysis" onRender={onRender}>
          <WithdrawalPhaseMonteCarloAnalysis />
        </Profiler>
      </SimulationStoreContext.Provider>,
    )

    expect(onRender).toHaveBeenCalledTimes(1)

    // Update unrelated slices (tax config and savings plan)
    act(() => {
      store.update({ steuerlast: 15, startEnd: [2025, 2045] })
    })

    expect(onRender).toHaveBeenCalledTimes(1)

    // Update return config slice -> should re-render
    act(() => {
      store.update({ randomSeed: 456 })
    })

    expect(onRender).toHaveBeenCalledTimes(2)
  })
})
