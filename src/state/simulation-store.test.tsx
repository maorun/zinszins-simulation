/// <reference types="@testing-library/jest-dom" />
import { act, render, renderHook, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { ReactNode } from 'react'
import { createDefaultConfiguration } from '~/contexts/helpers/default-config'
import { getGrundfreibetragForYear, LATEST_TAX_YEAR } from '@domain/tax-years'
import { SimulationProvider } from '~/contexts/SimulationContext'
import {
  SimulationStoreContext,
  createInitialState,
  createSetters,
  createSimulationStore,
  shallowEqual,
  useGoalsAndInsurance,
  useInflationConfig,
  useLifePlanning,
  usePerformSimulation,
  useReturnConfig,
  useSavingsPlan,
  useScenarioConfig,
  useSimulationResults,
  useSimulationSelector,
  useSimulationSetters,
  useSimulationStore,
  useSimulationUpdate,
  useTaxConfig,
  useWithdrawalConfig,
} from '.'
import { ALL_STATE_KEYS, GOALS_AND_INSURANCE_KEYS, INFLATION_CONFIG_KEYS, LIFE_PLANNING_KEYS, RETURN_CONFIG_KEYS, SAVINGS_PLAN_KEYS, SCENARIO_KEYS, SIMULATION_RESULT_KEYS, TAX_CONFIG_KEYS, WITHDRAWAL_CONFIG_KEYS } from './simulation-state'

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

  it('ignores keys that are not part of the state', () => {
    const store = createStore()
    const listener = vi.fn()
    store.subscribe(listener)

    store.update({ unknownKey: 1 } as never)

    expect(listener).not.toHaveBeenCalled()
    expect(store.getState()).not.toHaveProperty('unknownKey')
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

  it('creates setters that accept undefined for optional values', () => {
    const store = createStore()
    const setters = createSetters(store)
    setters.setRandomSeed(42)
    setters.setGender('female')

    setters.setRandomSeed(undefined)
    setters.setGender(previous => (previous === 'female' ? undefined : previous))

    expect(store.getState().randomSeed).toBeUndefined()
    expect(store.getState().gender).toBeUndefined()
  })

  it('creates one setter for each state key', () => {
    const setters = createSetters(createStore())

    expect(Object.keys(setters)).toHaveLength(ALL_STATE_KEYS.length)
    expect(setters).toHaveProperty('setEMRenteConfig')
    expect(setters).not.toHaveProperty('setEmRenteConfig')
  })

  it('calls each listener even when one listener throws, then rethrows', () => {
    const store = createStore()
    const failing = vi.fn(() => {
      throw new Error('listener failure')
    })
    const healthy = vi.fn()
    store.subscribe(failing)
    store.subscribe(healthy)

    expect(() => store.update({ steuerlast: 2 })).toThrow('listener failure')
    expect(healthy).toHaveBeenCalledTimes(1)
    expect(store.getState().steuerlast).toBe(2)
  })

  it('throws an AggregateError when several listeners fail', () => {
    const store = createStore()
    store.subscribe(() => {
      throw new Error('first')
    })
    store.subscribe(() => {
      throw new Error('second')
    })

    expect(() => store.update({ steuerlast: 5 })).toThrow(AggregateError)
  })

  it('handles a listener that unsubscribes itself and a nested update', () => {
    const store = createStore()
    const later = vi.fn()
    const unsubscribe = store.subscribe(() => {
      unsubscribe()
      store.update({ kirchensteuersatz: 7 })
    })
    store.subscribe(later)

    store.update({ steuerlast: 6 })

    expect(store.getState()).toMatchObject({ steuerlast: 6, kirchensteuersatz: 7 })
    expect(later).toHaveBeenCalled()

    later.mockClear()
    store.update({ steuerlast: 8 })
    expect(later).toHaveBeenCalledTimes(1)
  })

  it('assigns each state key to exactly one slice', () => {
    const slices = [
      TAX_CONFIG_KEYS, RETURN_CONFIG_KEYS, SCENARIO_KEYS, INFLATION_CONFIG_KEYS, SAVINGS_PLAN_KEYS,
      LIFE_PLANNING_KEYS, WITHDRAWAL_CONFIG_KEYS, GOALS_AND_INSURANCE_KEYS, SIMULATION_RESULT_KEYS,
    ].flat()

    expect([...slices].sort()).toEqual([...ALL_STATE_KEYS].sort())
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

  it('renders again when a selector reads a key outside of its slice (leak control)', () => {
    // A slice hook with an extra foreign key renders again for that key. This proves the test detects leaks.
    const store = createStore()
    const renders = vi.fn()
    const Leaky = () => {
      useSimulationSelector(state => ({ steuerlast: state.steuerlast, startEnd: state.startEnd }))
      renders()
      return null
    }
    render(<Leaky />, { wrapper: wrapperFor(store) })

    act(() => store.update({ startEnd: [2020, 2051] }))

    expect(renders).toHaveBeenCalledTimes(2)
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
  })

  it('keep the same reference for an equal selection of a new object', () => {
    const store = createStore()
    const { result } = renderHook(() => useSimulationSelector(state => ({ rendite: state.rendite })), {
      wrapper: wrapperFor(store),
    })
    const first = result.current

    act(() => store.update({ steuerlast: 4 }))

    expect(result.current).toBe(first)
  })

  it('read the new selector when only the selector changes', () => {
    const store = createStore()
    const { result, rerender } = renderHook(
      ({ key }: { key: 'rendite' | 'steuerlast' }) => useSimulationSelector(state => state[key]),
      { wrapper: wrapperFor(store), initialProps: { key: 'rendite' } },
    )
    expect(result.current).toBe(store.getState().rendite)

    rerender({ key: 'steuerlast' })

    expect(result.current).toBe(store.getState().steuerlast)
  })

  it('throw outside of a provider', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(() => renderHook(() => useSimulationStore())).toThrow(/SimulationProvider/)
    spy.mockRestore()
  })
})

describe('SimulationProvider store integration', () => {
  it('shares one state between useSimulationStore and the slice hooks', () => {
    localStorage.clear()
    const wrapper = ({ children }: { children: ReactNode }) => <SimulationProvider>{children}</SimulationProvider>
    const { result } = renderHook(() => ({ store: useSimulationStore(), setters: useSimulationSetters(), tax: useTaxConfig() }), {
      wrapper,
    })

    act(() => result.current.setters.setSteuerlast(17))

    expect(result.current.store.getState().steuerlast).toBe(17)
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
      const { startEnd } = useSavingsPlan()
      const { setStartEnd } = useSimulationSetters()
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

describe('initial state defaults', () => {
  const defaultConfig = createDefaultConfiguration()

  it.each([
    [11604, false],
    [23208, false],
    [undefined, false],
    [15000, true],
  ])('infers the Grundfreibetrag mode of a saved config with the amount %s', (amount, expectedManuell) => {
    const saved = { ...defaultConfig, grundfreibetragBetrag: amount, grundfreibetragManuell: undefined }

    const state = createInitialState({ initialConfig: defaultConfig, extendedInitialConfig: saved, defaultConfig })

    expect(state.grundfreibetragManuell).toBe(expectedManuell)
  })

  it('keeps an explicit Grundfreibetrag mode of a saved config', () => {
    const saved = { ...defaultConfig, grundfreibetragBetrag: 23208, grundfreibetragManuell: true }

    const state = createInitialState({ initialConfig: defaultConfig, extendedInitialConfig: saved, defaultConfig })

    expect(state.grundfreibetragManuell).toBe(true)
  })

  it('uses the former defaults for missing extended values', () => {
    const empty = {
      ...defaultConfig,
      steuerReduzierenEndkapitalSparphase: undefined,
      steuerReduzierenEndkapitalEntspharphase: undefined,
      grundfreibetragAktiv: undefined,
      grundfreibetragBetrag: undefined,
      grundfreibetragManuell: undefined,
      kirchensteuerAktiv: undefined,
      kirchensteuersatz: undefined,
      assetClass: undefined,
      customTeilfreistellungsquote: undefined,
      freistellungsauftragAccounts: undefined,
      useAutomaticCalculation: undefined,
      endOfLife: undefined,
      historicalIndex: undefined,
    }

    const state = createInitialState({ initialConfig: defaultConfig, extendedInitialConfig: empty, defaultConfig })

    expect(state).toMatchObject({
      steuerReduzierenEndkapitalSparphase: true,
      steuerReduzierenEndkapitalEntspharphase: true,
      grundfreibetragAktiv: true,
      grundfreibetragBetrag: getGrundfreibetragForYear(LATEST_TAX_YEAR),
      grundfreibetragManuell: false,
      kirchensteuerAktiv: false,
      kirchensteuersatz: 9,
      assetClass: 'equity-fund',
      customTeilfreistellungsquote: 0.3,
      freistellungsauftragAccounts: [],
      useAutomaticCalculation: true,
      endOfLife: defaultConfig.startEnd[1],
      historicalIndex: defaultConfig.historicalIndex,
      blackSwanReturns: null,
      blackSwanEventName: '',
      simulationData: null,
      isLoading: false,
      withdrawalResults: null,
    })
  })

  it('keeps populated extended values, also falsy ones', () => {
    const populated = {
      ...defaultConfig,
      kirchensteuerAktiv: true,
      kirchensteuersatz: 8,
      grundfreibetragAktiv: false,
      grundfreibetragBetrag: 0,
      useAutomaticCalculation: false,
    }

    const state = createInitialState({ initialConfig: defaultConfig, extendedInitialConfig: populated, defaultConfig })

    expect(state).toMatchObject({
      kirchensteuerAktiv: true,
      kirchensteuersatz: 8,
      grundfreibetragAktiv: false,
      grundfreibetragBetrag: 0,
      useAutomaticCalculation: false,
    })
  })
})

describe('slice and action hooks', () => {
  it('useReturnConfig returns return configuration slice', () => {
    const store = createStore()
    const { result } = renderHook(() => useReturnConfig(), { wrapper: wrapperFor(store) })
    expect(result.current.rendite).toBe(store.getState().rendite)
    expect(result.current.returnMode).toBe(store.getState().returnMode)
  })

  it('useScenarioConfig returns scenario configuration slice', () => {
    const store = createStore()
    const { result } = renderHook(() => useScenarioConfig(), { wrapper: wrapperFor(store) })
    expect(result.current.blackSwanReturns).toBe(store.getState().blackSwanReturns)
    expect(result.current.inflationScenarioName).toBe(store.getState().inflationScenarioName)
  })

  it('useInflationConfig returns inflation configuration slice', () => {
    const store = createStore()
    const { result } = renderHook(() => useInflationConfig(), { wrapper: wrapperFor(store) })
    expect(result.current.inflationAktivSparphase).toBe(store.getState().inflationAktivSparphase)
    expect(result.current.inflationsrateSparphase).toBe(store.getState().inflationsrateSparphase)
  })

  it('useLifePlanning returns life planning slice', () => {
    const store = createStore()
    const { result } = renderHook(() => useLifePlanning(), { wrapper: wrapperFor(store) })
    expect(result.current.endOfLife).toBe(store.getState().endOfLife)
    expect(result.current.planningMode).toBe(store.getState().planningMode)
  })

  it('useWithdrawalConfig returns withdrawal configuration slice', () => {
    const store = createStore()
    const { result } = renderHook(() => useWithdrawalConfig(), { wrapper: wrapperFor(store) })
    expect(result.current.careCostConfiguration).toBe(store.getState().careCostConfiguration)
    expect(result.current.withdrawalConfig).toBe(store.getState().withdrawalConfig)
  })

  it('useGoalsAndInsurance returns goals and insurance slice', () => {
    const store = createStore()
    const { result } = renderHook(() => useGoalsAndInsurance(), { wrapper: wrapperFor(store) })
    expect(result.current.financialGoals).toBe(store.getState().financialGoals)
    expect(result.current.emergencyFundConfig).toBe(store.getState().emergencyFundConfig)
  })

  it('useSimulationResults returns simulation results slice', () => {
    const store = createStore()
    const { result } = renderHook(() => useSimulationResults(), { wrapper: wrapperFor(store) })
    expect(result.current.simulationData).toBeNull()
    expect(result.current.isLoading).toBe(false)
    expect(result.current.withdrawalResults).toBeNull()
  })

  it('useSimulationUpdate updates store state with a stable callback', () => {
    const store = createStore()
    const { result, rerender } = renderHook(() => useSimulationUpdate(), { wrapper: wrapperFor(store) })
    const initialUpdate = result.current

    act(() => result.current({ rendite: 7.5 }))
    rerender()

    expect(result.current).toBe(initialUpdate)
    expect(store.getState().rendite).toBe(7.5)
  })

  it('useSimulationSetters returns memoized setters', () => {
    const store = createStore()
    const { result, rerender } = renderHook(() => useSimulationSetters(), { wrapper: wrapperFor(store) })
    const initialSetters = result.current

    act(() => result.current.setRendite(6.5))
    rerender()

    expect(result.current).toBe(initialSetters)
    expect(store.getState().rendite).toBe(6.5)
  })

  it('usePerformSimulation runs simulation and stores simulationData', async () => {
    const store = createStore()
    const { result } = renderHook(() => usePerformSimulation(), { wrapper: wrapperFor(store) })

    await act(async () => {
      await result.current({ rendite: 5 })
    })

    expect(store.getState().isLoading).toBe(false)
    expect(store.getState().simulationData).not.toBeNull()
    expect(store.getState().simulationData?.sparplanElements.length).toBeGreaterThan(0)
  })

  it('usePerformSimulation applies the church tax setting in the Günstigerprüfung', async () => {
    const totalTax = async (kirchensteuerAktiv: boolean): Promise<number> => {
      const store = createStore()
      store.update({
        startEnd: [2032, 2040],
        returnMode: 'fixed',
        rendite: 7,
        steuerlast: 26.375,
        teilfreistellungsquote: 30,
        freibetragPerYear: {},
        guenstigerPruefungAktiv: true,
        kirchensteuerAktiv,
        kirchensteuersatz: 9,
        sparplanElemente: [
          { start: new Date('2020-01-01'), type: 'einmalzahlung', einzahlung: 2000000, gewinn: 0, simulation: {} },
        ],
      })
      const { result } = renderHook(() => usePerformSimulation(), { wrapper: wrapperFor(store) })
      await act(async () => {
        await result.current()
      })
      const elements = store.getState().simulationData?.sparplanElements ?? []
      return elements.reduce(
        (sum, element) =>
          sum + Object.values(element.simulation ?? {}).reduce((yearSum, year) => yearSum + (year.bezahlteSteuer ?? 0), 0),
        0,
      )
    }

    const taxWithoutChurchTax = await totalTax(false)
    const taxWithChurchTax = await totalTax(true)

    expect(taxWithoutChurchTax).toBeGreaterThan(0)
    expect(taxWithChurchTax).toBeGreaterThan(taxWithoutChurchTax)
  })
})

