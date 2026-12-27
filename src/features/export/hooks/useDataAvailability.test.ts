import { renderHook } from '@testing-library/react'
import { describe, test, expect, vi, beforeEach } from 'vitest'
import { useDataAvailability } from './useDataAvailability'
import * as stateHooks from '~/state'

vi.mock('~/state')

function mockState(
  simulationData: unknown,
  withdrawalResults: unknown,
  withdrawalConfig: unknown,
) {
  vi.spyOn(stateHooks, 'useSimulationResults').mockReturnValue({
    simulationData,
    withdrawalResults,
    isLoading: false,
  } as never)
  vi.spyOn(stateHooks, 'useWithdrawalConfig').mockReturnValue({
    withdrawalConfig,
  } as never)
}

describe('useDataAvailability', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  test('returns false for all flags when no data available', () => {
    mockState(null, null, null)

    const { result } = renderHook(() => useDataAvailability())

    expect(result.current).toEqual({
      hasSavingsData: false,
      hasWithdrawalData: false,
      hasWithdrawalConfig: false,
      hasWithdrawalConfigFromStorage: false,
      hasWithdrawalCapability: false,
      hasAnyData: false,
    })
  })

  test('detects savings data when sparplanElements exist', () => {
    mockState({ sparplanElements: [{} as never] }, null, null)

    const { result } = renderHook(() => useDataAvailability())

    expect(result.current.hasSavingsData).toBe(true)
    expect(result.current.hasAnyData).toBe(true)
  })

  test('detects withdrawal data when withdrawalResults exist', () => {
    mockState(null, { years: [] }, null)

    const { result } = renderHook(() => useDataAvailability())

    expect(result.current.hasWithdrawalData).toBe(true)
    expect(result.current.hasAnyData).toBe(true)
    expect(result.current.hasWithdrawalCapability).toBe(true)
  })

  test('detects withdrawal config from formValue', () => {
    mockState(null, null, { formValue: {} })

    const { result } = renderHook(() => useDataAvailability())

    expect(result.current.hasWithdrawalConfig).toBe(true)
    expect(result.current.hasWithdrawalConfigFromStorage).toBe(true)
    expect(result.current.hasWithdrawalCapability).toBe(true)
    expect(result.current.hasAnyData).toBe(true)
  })

  test('detects withdrawal capability when savings data and config exist', () => {
    mockState({ sparplanElements: [{} as never] }, null, {})

    const { result } = renderHook(() => useDataAvailability())

    expect(result.current.hasSavingsData).toBe(true)
    expect(result.current.hasWithdrawalCapability).toBe(true)
  })

  test('detects withdrawal config from segmented withdrawal', () => {
    mockState(null, null, { useSegmentedWithdrawal: true, withdrawalSegments: [] })

    const { result } = renderHook(() => useDataAvailability())

    expect(result.current.hasWithdrawalConfigFromStorage).toBe(true)
    expect(result.current.hasWithdrawalCapability).toBe(true)
    expect(result.current.hasAnyData).toBe(true)
  })
})
