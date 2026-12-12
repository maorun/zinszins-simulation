/// <reference types="@testing-library/jest-dom" />
import { act, render, renderHook, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { ReactNode } from 'react'
import { createDefaultConfiguration } from '~/contexts/helpers/default-config'
import { SimulationProvider } from '~/contexts/SimulationContext'
import { useSimulation } from '~/contexts/useSimulation'
import {
  SimulationStoreContext,
  createInitialState,
  createSetters,
  createSimulationStore,
  shallowEqual,
  useSavingsPlan,
  useSimulationSelector,
  useSimulationStore,
  useTaxConfig,
  useWithdrawalConfig,
} from '.'

function createStore() {
  const defaultConfig = createDefaultConfiguration()
  return createSimulationStore(
    createInitialState({ initialConfig: defaultConfig, extendedInitialConfig: defaultConfig, defaultConfig }),
  )
}

function wrapperFor(store: ReturnType<typeof createStore>) {
  return ({ children }: { children: ReactNode }) => (
    <SimulationStoreContext.Provider value={store}>{children}</SimulationStoreContext.Provider>
  )
}

describe('simulation store', () => {
  it('notifies listeners only when a value changes', () => {
    const store = createStore()
    const listener = vi.fn()
    store.subscribe(listener)

    store.update({ steuerlast: store.getState().steuerlast })
    expect(listener).not.toHaveBeenCalled()

    store.update({ steuerlast: 12.5 })
    expect(listener).toHaveBeenCalledTimes(1)
    expect(store.getState().steuerlast).toBe(12.5)
  })

  it('merges a patch of several values in one notification', () => {
    const store = createStore()
    const listener = vi.fn()
    store.subscribe(listener)

    store.update({ steuerlast: 10, kirchensteuerAktiv: true })

    expect(listener).toHaveBeenCalledTimes(1)
    expect(store.getState()).toMatchObject({ steuerlast: 10, kirchensteuerAktiv: true })
  })

  it('stops notifying after unsubscribe', () => {
    const store = createStore()
    const listener = vi.fn()
    const unsubscribe = store.subscribe(listener)
    unsubscribe()

    store.update({ steuerlast: 1 })

    expect(listener).not.toHaveBeenCalled()
  })

  it('creates setters that accept a value or an updater function', () => {
    const store = createStore()
    const setters = createSetters(store)

    setters.setSteuerlast(20)
    setters.setSteuerlast(previous => previous + 1)
    setters.setEMRenteConfig(null)

    expect(store.getState().steuerlast).toBe(21)
    expect(store.getState().emRenteConfig).toBeNull()
  })

  it('compares objects shallowly', () => {
    expect(shallowEqual({ a: 1, b: [1] }, { a: 1, b: [1] })).toBe(false)
    const shared = [1]
    expect(shallowEqual({ a: 1, b: shared }, { a: 1, b: shared })).toBe(true)
    expect(shallowEqual({ a: 1 }, { a: 1, b: 2 })).toBe(false)
  })
})

describe('slice isolation', () => {
  function setup(selectTax: () => unknown = useTaxConfig) {
    const store = createStore()
    const taxRenders = vi.fn()
    const savingsRenders = vi.fn()

    const TaxComponent = () => {
      const slice = selectTax() as { steuerlast: number }
      taxRenders()
      return <div data-testid="tax">{slice.steuerlast}</div>
    }
    const SavingsComponent = () => {
      const { startEnd } = useSavingsPlan()
      savingsRenders()
      return <div data-testid="savings">{startEnd[1]}</div>
    }

    render(
      <>
        <TaxComponent />
        <SavingsComponent />
      </>,
      { wrapper: wrapperFor(store) },
    )
    return { store, taxRenders, savingsRenders }
  }

  it('renders again only the component of the changed slice', () => {
    const { store, taxRenders, savingsRenders } = setup()
    expect(taxRenders).toHaveBeenCalledTimes(1)
    expect(savingsRenders).toHaveBeenCalledTimes(1)

    act(() => store.update({ steuerlast: 11 }))

    expect(screen.getByTestId('tax')).toHaveTextContent('11')
    expect(taxRenders).toHaveBeenCalledTimes(2)
    expect(savingsRenders).toHaveBeenCalledTimes(1)

    const [start, end] = store.getState().startEnd
    act(() => store.update({ startEnd: [start, end + 1] }))

    expect(screen.getByTestId('savings')).toHaveTextContent(String(end + 1))
    expect(savingsRenders).toHaveBeenCalledTimes(2)
    expect(taxRenders).toHaveBeenCalledTimes(2)
  })

  it('does not render a slice again for a value outside the slice', () => {
    const { store, taxRenders, savingsRenders } = setup()

    act(() => store.update({ simulationData: { sparplanElements: [] }, isLoading: true }))

    expect(taxRenders).toHaveBeenCalledTimes(1)
    expect(savingsRenders).toHaveBeenCalledTimes(1)
  })

  it('detects missing isolation: a whole-state selector renders again for each change', () => {
    // Control case. Without slice selection, a change of the savings value would render the tax component.
    const { store, taxRenders } = setup(() => useSimulationSelector(state => state))

    act(() => store.update({ startEnd: [2020, 2050] }))

    expect(taxRenders).toHaveBeenCalledTimes(2)
  })
})

describe('selector hooks', () => {
  it('return a stable object when the slice does not change', () => {
    const store = createStore()
    const { result, rerender } = renderHook(() => useWithdrawalConfig(), { wrapper: wrapperFor(store) })
    const first = result.current

    rerender()
    act(() => store.update({ steuerlast: 3 }))

    expect(result.current).toBe(first)
  })

  it('do not loop with a selector that builds a new object', () => {
    const store = createStore()
    const selector = vi.fn((state: ReturnType<typeof store.getState>) => ({ rendite: state.rendite }))
    const { result } = renderHook(() => useSimulationSelector(selector), { wrapper: wrapperFor(store) })

    act(() => store.update({ steuerlast: 4 }))

    expect(result.current).toEqual({ rendite: store.getState().rendite })
    expect(selector.mock.calls.length).toBeLessThan(10)
  })

  it('throw outside of a provider', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(() => renderHook(() => useSimulationStore())).toThrow(/SimulationProvider/)
    spy.mockRestore()
  })
})

describe('compatibility with useSimulation', () => {
  it('shares one state between useSimulation and the slice hooks', () => {
    localStorage.clear()
    const wrapper = ({ children }: { children: ReactNode }) => <SimulationProvider>{children}</SimulationProvider>
    const { result } = renderHook(() => ({ legacy: useSimulation(), tax: useTaxConfig() }), { wrapper })

    act(() => result.current.legacy.setSteuerlast(17))

    expect(result.current.legacy.steuerlast).toBe(17)
    expect(result.current.tax.steuerlast).toBe(17)
  })

  it('does not render a slice consumer again for a change of another slice', () => {
    localStorage.clear()
    const taxRenders = vi.fn()
    const Tax = () => {
      useTaxConfig()
      taxRenders()
      return null
    }
    const Writer = () => {
      const { setStartEnd, startEnd } = useSimulation()
      return <button onClick={() => setStartEnd([startEnd[0], startEnd[1] + 1])}>go</button>
    }
    render(
      <SimulationProvider>
        <Tax />
        <Writer />
      </SimulationProvider>,
    )
    const before = taxRenders.mock.calls.length

    act(() => screen.getByText('go').click())

    // Tax is a child that the provider does not re-create, so only a context change could render it again.
    expect(taxRenders.mock.calls.length).toBe(before)
  })
})
