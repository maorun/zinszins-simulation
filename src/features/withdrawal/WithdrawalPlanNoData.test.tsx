/// <reference types="@testing-library/jest-dom" />
import { render } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import WithdrawalPlan from './WithdrawalPlan'
import { SimulationStoreContext, createInitialState, createSimulationStore } from '~/state'
import { createDefaultConfiguration } from '~/contexts/helpers/default-config'

describe('WithdrawalPlan without simulation data', () => {
  it('renders nothing', () => {
    const defaultConfig = createDefaultConfiguration()
    const store = createSimulationStore({
      ...createInitialState({ initialConfig: defaultConfig, extendedInitialConfig: defaultConfig, defaultConfig }),
      simulationData: null,
    })
    const { container } = render(
      <SimulationStoreContext.Provider value={store}>
        <WithdrawalPlan />
      </SimulationStoreContext.Provider>,
    )
    expect(container).toBeEmptyDOMElement()
  })
})
