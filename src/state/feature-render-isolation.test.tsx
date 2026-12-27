/// <reference types="@testing-library/jest-dom" />
import { act, render } from '@testing-library/react'
import { Profiler } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { createDefaultConfiguration } from '~/contexts/helpers/default-config'
import FixedReturnConfiguration from '~/features/return-config/FixedReturnConfiguration'
import SavingsPlanSimulation from '~/features/savings-plan/SavingsPlanSimulation'
import { TaxLossHarvestingCard } from '~/features/tax/TaxLossHarvestingCard'
import { SimulationStoreContext, createInitialState, createSimulationStore } from '.'

function createTestStore() {
  const defaultConfig = createDefaultConfiguration()
  return createSimulationStore(
    createInitialState({ initialConfig: defaultConfig, extendedInitialConfig: defaultConfig, defaultConfig }),
  )
}

describe('feature render isolation (return-config, savings-plan, tax)', () => {
  it('does not re-render FixedReturnConfiguration when unrelated slices change', () => {
    const store = createTestStore()
    const onRender = vi.fn()

    render(
      <SimulationStoreContext.Provider value={store}>
        <Profiler id="fixed-return" onRender={onRender}>
          <FixedReturnConfiguration />
        </Profiler>
      </SimulationStoreContext.Provider>,
    )

    const rendersAfterMount = onRender.mock.calls.length
    expect(rendersAfterMount).toBeGreaterThanOrEqual(1)

    act(() => {
      store.update({ steuerlast: 15, startEnd: [2025, 2045], isLoading: true })
    })

    expect(onRender).toHaveBeenCalledTimes(rendersAfterMount)

    act(() => {
      store.update({ rendite: 7.5 })
    })

    expect(onRender.mock.calls.length).toBeGreaterThan(rendersAfterMount)
  })

  it('does not re-render SavingsPlanSimulation when unrelated slices change', () => {
    const store = createTestStore()
    const onRender = vi.fn()

    render(
      <SimulationStoreContext.Provider value={store}>
        <Profiler id="savings-plan-sim" onRender={onRender}>
          <SavingsPlanSimulation />
        </Profiler>
      </SimulationStoreContext.Provider>,
    )

    const rendersAfterMount = onRender.mock.calls.length
    expect(rendersAfterMount).toBeGreaterThanOrEqual(1)

    act(() => {
      store.update({ steuerlast: 18, rendite: 6.5 })
    })

    expect(onRender).toHaveBeenCalledTimes(rendersAfterMount)

    act(() => {
      store.update({ simulationData: { sparplanElements: [] } })
    })

    expect(onRender.mock.calls.length).toBeGreaterThan(rendersAfterMount)
  })

  it('does not re-render TaxLossHarvestingCard when unrelated slices change', () => {
    const store = createTestStore()
    const onRender = vi.fn()

    render(
      <SimulationStoreContext.Provider value={store}>
        <Profiler id="tax-loss-harvesting" onRender={onRender}>
          <TaxLossHarvestingCard />
        </Profiler>
      </SimulationStoreContext.Provider>,
    )

    const rendersAfterMount = onRender.mock.calls.length
    expect(rendersAfterMount).toBeGreaterThanOrEqual(1)

    act(() => {
      store.update({ rendite: 8, startEnd: [2024, 2050], isLoading: true })
    })

    expect(onRender).toHaveBeenCalledTimes(rendersAfterMount)

    act(() => {
      store.update({ steuerlast: 25 })
    })

    expect(onRender.mock.calls.length).toBeGreaterThan(rendersAfterMount)
  })
})
