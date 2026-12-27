/// <reference types="@testing-library/jest-dom" />
import { act, render } from '@testing-library/react'
import { Profiler } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { createDefaultConfiguration } from '~/contexts/helpers/default-config'
import { SimulationStoreContext, createInitialState, createSimulationStore } from '~/state'
import { useAnalysisConfig } from './useAnalysisConfig'
import { useCurrentConfiguration } from './useCurrentConfiguration'
import { useHomePageLogic } from './useHomePageLogic'
import { useLoadSavedScenario } from './useLoadSavedScenario'

function createTestStore() {
  const defaultConfig = createDefaultConfiguration()
  return createSimulationStore(
    createInitialState({ initialConfig: defaultConfig, extendedInitialConfig: defaultConfig, defaultConfig }),
  )
}

function AnalysisConfigProbe() {
  useAnalysisConfig()
  return null
}

function CurrentConfigurationProbe({ onGetter }: { onGetter: (getter: ReturnType<typeof useCurrentConfiguration>) => void }) {
  const getCurrentConfiguration = useCurrentConfiguration()
  onGetter(getCurrentConfiguration)
  return null
}

function LoadSavedScenarioProbe() {
  useLoadSavedScenario()
  return null
}

function HomePageLogicProbe() {
  useHomePageLogic()
  return null
}

describe('hooks render isolation', () => {
  it('does not re-render useAnalysisConfig when unrelated slices change', () => {
    const store = createTestStore()
    const onRender = vi.fn()

    render(
      <SimulationStoreContext.Provider value={store}>
        <Profiler id="analysis-config" onRender={onRender}>
          <AnalysisConfigProbe />
        </Profiler>
      </SimulationStoreContext.Provider>,
    )

    const rendersAfterMount = onRender.mock.calls.length
    expect(rendersAfterMount).toBeGreaterThanOrEqual(1)

    act(() => {
      store.update({ endOfLife: 2075, isLoading: true, blackSwanEventName: 'Crash' })
    })

    expect(onRender).toHaveBeenCalledTimes(rendersAfterMount)

    act(() => {
      store.update({ rendite: 7.5 })
    })

    expect(onRender.mock.calls.length).toBeGreaterThan(rendersAfterMount)
  })

  it('never re-renders useCurrentConfiguration and reads latest state on demand', () => {
    const store = createTestStore()
    const onRender = vi.fn()
    let latestGetter: ReturnType<typeof useCurrentConfiguration> | undefined

    render(
      <SimulationStoreContext.Provider value={store}>
        <Profiler id="current-configuration" onRender={onRender}>
          <CurrentConfigurationProbe
            onGetter={getter => {
              latestGetter = getter
            }}
          />
        </Profiler>
      </SimulationStoreContext.Provider>,
    )

    const rendersAfterMount = onRender.mock.calls.length
    expect(rendersAfterMount).toBeGreaterThanOrEqual(1)

    act(() => {
      store.update({ rendite: 8.25, steuerlast: 19, endOfLife: 2085 })
    })

    expect(onRender).toHaveBeenCalledTimes(rendersAfterMount)
    expect(latestGetter?.().rendite).toBe(8.25)
    expect(latestGetter?.().steuerlast).toBe(19)
    expect(latestGetter?.().endOfLife).toBe(2085)
  })

  it('never re-renders useLoadSavedScenario when state changes', () => {
    const store = createTestStore()
    const onRender = vi.fn()

    render(
      <SimulationStoreContext.Provider value={store}>
        <Profiler id="load-saved-scenario" onRender={onRender}>
          <LoadSavedScenarioProbe />
        </Profiler>
      </SimulationStoreContext.Provider>,
    )

    const rendersAfterMount = onRender.mock.calls.length
    expect(rendersAfterMount).toBeGreaterThanOrEqual(1)

    act(() => {
      store.update({ rendite: 6.5, steuerlast: 20, isLoading: true })
    })

    expect(onRender).toHaveBeenCalledTimes(rendersAfterMount)
  })

  it('does not re-render useHomePageLogic when unrelated slices change', () => {
    const store = createTestStore()
    const onRender = vi.fn()

    render(
      <SimulationStoreContext.Provider value={store}>
        <Profiler id="homepage-logic" onRender={onRender}>
          <HomePageLogicProbe />
        </Profiler>
      </SimulationStoreContext.Provider>,
    )

    const rendersAfterMount = onRender.mock.calls.length
    expect(rendersAfterMount).toBeGreaterThanOrEqual(1)

    act(() => {
      store.update({ steuerlast: 22, isLoading: true, inflationAktivSparphase: true })
    })

    expect(onRender).toHaveBeenCalledTimes(rendersAfterMount)

    act(() => {
      store.update({ endOfLife: 2090 })
    })

    expect(onRender.mock.calls.length).toBeGreaterThan(rendersAfterMount)
  })
})
