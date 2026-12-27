import { Profiler } from 'react'
import { act, render } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import {
  SimulationStoreContext,
  createInitialState,
  createSimulationStore,
} from '~/state'
import { createDefaultConfiguration } from '~/contexts/helpers/default-config'
import { ImmobilienSteueroptimierungCard } from '../sonstiges/ImmobilienSteueroptimierungCard'
import { WizardStep1Zeitspanne } from './wizard/WizardStep1Zeitspanne'
import { FinancialGoalsKPIDashboard } from '../goals/FinancialGoalsKPIDashboard'
import { RuerupVsEtfComparisonCard } from '../pension/RuerupVsEtfComparisonCard'

function createTestStore() {
  const defaultConfig = createDefaultConfiguration()
  return createSimulationStore(
    createInitialState({ initialConfig: defaultConfig, extendedInitialConfig: defaultConfig, defaultConfig }),
  )
}

describe('migrated components selector render isolation', () => {
  it('does not re-render ImmobilienSteueroptimierungCard when unrelated slices change', () => {
    const store = createTestStore()
    const onRender = vi.fn()

    render(
      <SimulationStoreContext.Provider value={store}>
        <Profiler id="immo" onRender={onRender}>
          <ImmobilienSteueroptimierungCard />
        </Profiler>
      </SimulationStoreContext.Provider>,
    )

    const initialRenders = onRender.mock.calls.length

    act(() => {
      store.update({
        startEnd: [2025, 2050],
        endOfLife: 2085,
        simulationData: { sparplanElements: [] },
      })
    })

    expect(onRender).toHaveBeenCalledTimes(initialRenders)

    act(() => {
      store.update({ guenstigerPruefungAktiv: !store.getState().guenstigerPruefungAktiv })
    })

    expect(onRender.mock.calls.length).toBeGreaterThan(initialRenders)
  })

  it('does not re-render WizardStep1Zeitspanne when unrelated slices change', () => {
    const store = createTestStore()
    const onRender = vi.fn()

    render(
      <SimulationStoreContext.Provider value={store}>
        <Profiler id="wizard1" onRender={onRender}>
          <WizardStep1Zeitspanne />
        </Profiler>
      </SimulationStoreContext.Provider>,
    )

    const initialRenders = onRender.mock.calls.length

    act(() => {
      store.update({
        steuerlast: 15,
        rendite: 7,
        simulationData: { sparplanElements: [] },
      })
    })

    expect(onRender).toHaveBeenCalledTimes(initialRenders)

    act(() => {
      store.update({ endOfLife: 2090 })
    })

    expect(onRender.mock.calls.length).toBeGreaterThan(initialRenders)
  })

  it('does not re-render FinancialGoalsKPIDashboard when unrelated slices change', () => {
    const store = createTestStore()
    const onRender = vi.fn()

    render(
      <SimulationStoreContext.Provider value={store}>
        <Profiler id="goals" onRender={onRender}>
          <FinancialGoalsKPIDashboard />
        </Profiler>
      </SimulationStoreContext.Provider>,
    )

    const initialRenders = onRender.mock.calls.length

    act(() => {
      store.update({
        steuerlast: 20,
        endOfLife: 2085,
        rendite: 6,
      })
    })

    expect(onRender).toHaveBeenCalledTimes(initialRenders)

    act(() => {
      store.update({
        financialGoals: [
          {
            id: 'goal-1',
            type: 'retirement',
            name: 'Ruhestand',
            targetAmount: 100000,
            active: true,
          },
        ],
      })
    })

    expect(onRender.mock.calls.length).toBeGreaterThan(initialRenders)
  })

  it('does not re-render RuerupVsEtfComparisonCard when unrelated slices change', () => {
    const store = createTestStore()
    const onRender = vi.fn()

    render(
      <SimulationStoreContext.Provider value={store}>
        <Profiler id="ruerup" onRender={onRender}>
          <RuerupVsEtfComparisonCard />
        </Profiler>
      </SimulationStoreContext.Provider>,
    )

    const initialRenders = onRender.mock.calls.length

    act(() => {
      store.update({
        startEnd: [2026, 2045],
        endOfLife: 2088,
        simulationData: { sparplanElements: [] },
      })
    })

    expect(onRender).toHaveBeenCalledTimes(initialRenders)

    act(() => {
      store.update({ steuerlast: 25 })
    })

    expect(onRender.mock.calls.length).toBeGreaterThan(initialRenders)
  })
})
