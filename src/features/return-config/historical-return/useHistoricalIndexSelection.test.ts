import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook } from '@testing-library/react'
import { useHistoricalIndexSelection } from './useHistoricalIndexSelection'
import * as stateModule from '~/state'

// Mock the state hooks
vi.mock('~/state', () => ({
  useReturnConfig: vi.fn(),
  useSimulationSetters: vi.fn(),
  usePerformSimulation: vi.fn(),
}))

describe('useHistoricalIndexSelection', () => {
  const mockSetHistoricalIndex = vi.fn()
  const mockPerformSimulation = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
    vi.spyOn(stateModule, 'useReturnConfig').mockReturnValue({
      historicalIndex: 'dax',
    } as unknown as ReturnType<typeof stateModule.useReturnConfig>)
    vi.spyOn(stateModule, 'useSimulationSetters').mockReturnValue({
      setHistoricalIndex: mockSetHistoricalIndex,
    } as unknown as ReturnType<typeof stateModule.useSimulationSetters>)
    vi.spyOn(stateModule, 'usePerformSimulation').mockReturnValue(mockPerformSimulation)
  })

  it('should initialize with default index if no historicalIndex is set', () => {
    vi.spyOn(stateModule, 'useReturnConfig').mockReturnValue({
      historicalIndex: '',
    } as unknown as ReturnType<typeof stateModule.useReturnConfig>)

    const { result } = renderHook(() => useHistoricalIndexSelection())

    expect(result.current.selectedIndexId).toBe('dax')
  })

  it('should initialize with the current historicalIndex from context', () => {
    vi.spyOn(stateModule, 'useReturnConfig').mockReturnValue({
      historicalIndex: 'sp500',
    } as unknown as ReturnType<typeof stateModule.useReturnConfig>)

    const { result } = renderHook(() => useHistoricalIndexSelection())

    expect(result.current.selectedIndexId).toBe('sp500')
  })

  it('should handle index change correctly', () => {
    const { result } = renderHook(() => useHistoricalIndexSelection())

    // Call handleIndexChange with a new index
    result.current.handleIndexChange('msci-world')

    // Verify that the context functions were called
    expect(mockSetHistoricalIndex).toHaveBeenCalledWith('msci-world')
    expect(mockPerformSimulation).toHaveBeenCalled()
  })
})
