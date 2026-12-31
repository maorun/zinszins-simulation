import { renderHook, waitFor } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { buildPlanConfig, useSimulationExecution, type SimulationExecutionState } from './useSimulationExecution'
import { createDefaultMultiAssetConfig } from '@domain/multi-asset-portfolio'
import * as runPlanModule from '@domain/engine/run-plan'

// Mock the engine entry point, keep createPlanConfig
vi.mock('@domain/engine/run-plan', async importOriginal => ({
  ...(await importOriginal<typeof import('@domain/engine/run-plan')>()),
  runPlan: vi.fn(),
}))

describe('useSimulationExecution', () => {
  const mockSetIsLoading = vi.fn()
  const mockSetSimulationData = vi.fn()

  const mockState: SimulationExecutionState = {
    rendite: 5,
    returnMode: 'fixed',
    averageReturn: 7,
    standardDeviation: 15,
    randomSeed: undefined,
    variableReturns: {},
    historicalIndex: 'MSCI_WORLD',
    blackSwanReturns: null,
    inflationScenarioRates: null,
    inflationScenarioReturnModifiers: null,
    multiAssetConfig: createDefaultMultiAssetConfig(),
    simulationAnnual: 'yearly',
    sparplanElemente: [],
    startEnd: [2040, 2023],
    steuerlast: 26.375,
    teilfreistellungsquote: 30,
    freibetragPerYear: { 2024: 2000 },
    basiszinsConfiguration: {
      2024: { year: 2024, rate: 2.5, source: 'manual' },
    },
    steuerReduzierenEndkapitalSparphase: false,
    inflationAktivSparphase: false,
    inflationsrateSparphase: 2,
    inflationAnwendungSparphase: 'sparplan',
    guenstigerPruefungAktiv: false,
    personalTaxRate: 0,
    kirchensteuerAktiv: false,
    kirchensteuersatz: 9,
  }

  const mockSimulationResult = [{ year: 2024, value: 1000 }]

  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(runPlanModule.runPlan).mockReturnValue({ savings: mockSimulationResult as any, withdrawal: null })
  })

  it('passes the church tax setting to the plan configuration', () => {
    const config = buildPlanConfig({ ...mockState, kirchensteuerAktiv: true, kirchensteuersatz: 8 })

    expect(config.kirchensteuerAktiv).toBe(true)
    expect(config.kirchensteuersatz).toBe(8)
  })

  it('returns performSimulation function', () => {
    const { result } = renderHook(() => useSimulationExecution(mockState, mockSetIsLoading, mockSetSimulationData))

    expect(result.current.performSimulation).toBeDefined()
    expect(typeof result.current.performSimulation).toBe('function')
  })

  it('executes simulation with default parameters', async () => {
    const { result } = renderHook(() => useSimulationExecution(mockState, mockSetIsLoading, mockSetSimulationData))

    await result.current.performSimulation()

    await waitFor(() => {
      expect(mockSetIsLoading).toHaveBeenCalledWith(true)
      expect(runPlanModule.runPlan).toHaveBeenCalledWith(
        expect.objectContaining({ startEnd: mockState.startEnd, steuerlast: 26.375 }),
        expect.objectContaining({ elements: mockState.sparplanElemente, renditeOverride: undefined }),
      )
      expect(mockSetSimulationData).toHaveBeenCalledWith({
        sparplanElements: mockSimulationResult,
      })
      expect(mockSetIsLoading).toHaveBeenCalledWith(false)
    })
  })

  it('executes simulation with overridden rendite', async () => {
    const { result } = renderHook(() => useSimulationExecution(mockState, mockSetIsLoading, mockSetSimulationData))

    const overwrite = { rendite: 8 }
    await result.current.performSimulation(overwrite)

    await waitFor(() => {
      expect(runPlanModule.runPlan).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ renditeOverride: 8 }),
      )
    })
  })

  it('sets loading state correctly during simulation', async () => {
    const { result } = renderHook(() => useSimulationExecution(mockState, mockSetIsLoading, mockSetSimulationData))

    await result.current.performSimulation()

    await waitFor(() => {
      // Should call setIsLoading(true) first
      expect(mockSetIsLoading).toHaveBeenNthCalledWith(1, true)
      // Then setIsLoading(false) at the end
      expect(mockSetIsLoading).toHaveBeenNthCalledWith(2, false)
    })
  })

  it('handles simulation errors gracefully', async () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const error = new Error('Simulation failed')
    vi.mocked(runPlanModule.runPlan).mockImplementation(() => {
      throw error
    })

    const { result } = renderHook(() => useSimulationExecution(mockState, mockSetIsLoading, mockSetSimulationData))

    await result.current.performSimulation()

    await waitFor(() => {
      expect(consoleErrorSpy).toHaveBeenCalledWith('Simulation error:', error)
      // Should still set loading to false after error
      expect(mockSetIsLoading).toHaveBeenCalledWith(false)
    })

    consoleErrorSpy.mockRestore()
  })

  it('does not recreate performSimulation when setters remain stable', () => {
    const { result, rerender } = renderHook(
      ({ state }) => useSimulationExecution(state, mockSetIsLoading, mockSetSimulationData),
      { initialProps: { state: mockState } },
    )

    const firstPerformSimulation = result.current.performSimulation

    // Rerender with the same state object - performSimulation should not change
    rerender({ state: mockState })

    expect(result.current.performSimulation).toBe(firstPerformSimulation)
  })

  it('recreates performSimulation when state changes', () => {
    const { result, rerender } = renderHook(
      ({ state }) => useSimulationExecution(state, mockSetIsLoading, mockSetSimulationData),
      { initialProps: { state: mockState } },
    )

    const firstPerformSimulation = result.current.performSimulation

    // Rerender with a different state object (e.g., changed rendite)
    const newState = { ...mockState, rendite: 10 }
    rerender({ state: newState })

    expect(result.current.performSimulation).not.toBe(firstPerformSimulation)
  })

  it('follows exhaustive-deps rule by including all dependencies', async () => {
    // This test verifies that the hook works correctly with all dependencies
    const updatedState = {
      ...mockState,
      rendite: 8,
      returnMode: 'random' as const,
      averageReturn: 9,
    }

    const { result } = renderHook(() => useSimulationExecution(updatedState, mockSetIsLoading, mockSetSimulationData))

    await result.current.performSimulation()

    await waitFor(() => {
      // Verify that the updated state is used in the simulation
      expect(runPlanModule.runPlan).toHaveBeenCalledWith(
        expect.objectContaining({ rendite: 8, returnMode: 'random', averageReturn: 9 }),
        expect.anything(),
      )
    })
  })
})
