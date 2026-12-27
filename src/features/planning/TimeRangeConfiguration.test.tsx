/// <reference types="@testing-library/jest-dom" />
import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import TimeRangeConfiguration from './TimeRangeConfiguration'
import { SimulationStoreContext, createInitialState, createSimulationStore } from '~/state'
import { createDefaultConfiguration } from '~/contexts/helpers/default-config'

describe('TimeRangeConfiguration', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders the time range configuration section', () => {
    const defaultConfig = createDefaultConfiguration()
    const store = createSimulationStore({
      ...createInitialState({ initialConfig: defaultConfig, extendedInitialConfig: defaultConfig, defaultConfig }),
      startEnd: [2040, 2069],
    })
    render(
      <SimulationStoreContext.Provider value={store}>
        <TimeRangeConfiguration />
      </SimulationStoreContext.Provider>,
    )
    expect(screen.getAllByText(/Sparphase-Ende/)[0]).toBeInTheDocument()
  })

  it('should call performSimulation after changing start end year', async () => {
    const defaultConfig = createDefaultConfiguration()
    const store = createSimulationStore({
      ...createInitialState({ initialConfig: defaultConfig, extendedInitialConfig: defaultConfig, defaultConfig }),
      startEnd: [2040, 2069],
      sparplan: [],
      simulationAnnual: 'yearly',
    })
    const updateSpy = vi.spyOn(store, 'update')

    render(
      <SimulationStoreContext.Provider value={store}>
        <TimeRangeConfiguration />
      </SimulationStoreContext.Provider>,
    )

    // Find and expand the configuration section
    const expandButton = screen.getAllByText(/Sparphase-Ende/)[0].closest('div')
    fireEvent.click(expandButton!)

    // Find the plus button to increase the year
    const plusButtons = screen.getAllByRole('button')
    const plusButton = plusButtons.find(
      button =>
        button.querySelector('svg') &&
        !(button as HTMLButtonElement).disabled &&
        button.getAttribute('aria-expanded') !== 'false',
    )

    expect(plusButton).toBeTruthy()

    // Click the plus button to change the year
    fireEvent.click(plusButton!)

    // Verify that startEnd and sparplanElemente were updated in the store
    expect(updateSpy).toHaveBeenCalled()
    const newStartEnd = store.getState().startEnd
    expect(newStartEnd[0]).not.toBe(2040) // Should be different from the original 2040
    expect(newStartEnd[1]).toBe(2069) // End year should remain the same
    expect(updateSpy.mock.calls.some(([patch]) => 'sparplanElemente' in patch)).toBe(true)
  })
})
