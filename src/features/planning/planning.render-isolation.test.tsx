import { Profiler } from 'react'
import { act, render } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import TimeRangeConfiguration from './TimeRangeConfiguration'
import { createDefaultConfiguration } from '~/contexts/helpers/default-config'
import { SimulationStoreContext, createInitialState, createSimulationStore } from '~/state'

describe('planning render isolation', () => {
  it('does not re-render TimeRangeConfiguration when unrelated slices change', () => {
    const defaultConfig = createDefaultConfiguration()
    const store = createSimulationStore({
      ...createInitialState({ initialConfig: defaultConfig, extendedInitialConfig: defaultConfig, defaultConfig }),
      startEnd: [2040, 2069],
    })
    const onRender = vi.fn()

    render(
      <SimulationStoreContext.Provider value={store}>
        <Profiler id="TimeRangeConfiguration" onRender={onRender}>
          <TimeRangeConfiguration />
        </Profiler>
      </SimulationStoreContext.Provider>,
    )

    expect(onRender).toHaveBeenCalled()
    onRender.mockClear()

    // Update unrelated slices (tax config and life planning)
    act(() => {
      store.update({ steuerlast: 15, endOfLife: 2090 })
    })

    expect(onRender).not.toHaveBeenCalled()

    // Update savings plan slice -> should re-render
    act(() => {
      store.update({ startEnd: [2040, 2075] })
    })

    expect(onRender).toHaveBeenCalled()
  })
})
