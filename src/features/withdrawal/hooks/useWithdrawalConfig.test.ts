import { renderHook, act } from '@testing-library/react'
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { createElement, type ReactNode } from 'react'
import { useWithdrawalConfig } from './useWithdrawalConfig'
import { SimulationStoreContext, createInitialState, createSimulationStore } from '~/state'
import { createDefaultConfiguration } from '~/contexts/helpers/default-config'
import type { SegmentedComparisonStrategy } from '~/infrastructure/storage/config-storage'

describe('useWithdrawalConfig', () => {
  const createTestWrapper = () => {
    const defaultConfig = createDefaultConfiguration()
    const store = createSimulationStore({
      ...createInitialState({ initialConfig: defaultConfig, extendedInitialConfig: defaultConfig, defaultConfig }),
      withdrawalConfig: null,
      endOfLife: 2080,
    })
    const updateSpy = vi.spyOn(store, 'update')
    const wrapper = ({ children }: { children: ReactNode }) =>
      createElement(SimulationStoreContext.Provider, { value: store }, children)
    return { store, updateSpy, wrapper }
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('creates default configuration when none exists', () => {
    const { wrapper } = createTestWrapper()
    const { result } = renderHook(() => useWithdrawalConfig(), { wrapper })

    expect(result.current.currentConfig).toBeDefined()
    // endOfLife is now managed globally, not in formValue
    expect(result.current.currentConfig.formValue.strategie).toBe('4prozent')
    expect(result.current.currentConfig.formValue.rendite).toBe(5)
  })

  it('provides update functions', () => {
    const { wrapper } = createTestWrapper()
    const { result } = renderHook(() => useWithdrawalConfig(), { wrapper })

    expect(typeof result.current.updateConfig).toBe('function')
    expect(typeof result.current.updateFormValue).toBe('function')
    expect(typeof result.current.updateComparisonStrategy).toBe('function')
    expect(typeof result.current.updateSegmentedComparisonStrategy).toBe('function')
    expect(typeof result.current.addSegmentedComparisonStrategy).toBe('function')
    expect(typeof result.current.removeSegmentedComparisonStrategy).toBe('function')
  })

  it('creates default comparison strategies', () => {
    const { wrapper } = createTestWrapper()
    const { result } = renderHook(() => useWithdrawalConfig(), { wrapper })

    expect(result.current.currentConfig.comparisonStrategies).toHaveLength(3)
    expect(result.current.currentConfig.comparisonStrategies[0].name).toBe('3% Regel')
    expect(result.current.currentConfig.comparisonStrategies[1].name).toBe('Monatlich 1.500€')
    expect(result.current.currentConfig.comparisonStrategies[2].name).toBe('Drei-Eimer 15k€')
  })

  it('creates default withdrawal segments', () => {
    const { wrapper } = createTestWrapper()
    const { result } = renderHook(() => useWithdrawalConfig(), { wrapper })

    expect(result.current.currentConfig.withdrawalSegments).toHaveLength(1)
    expect(result.current.currentConfig.withdrawalSegments[0].name).toBe('Hauptphase')
  })

  it('sets default values correctly', () => {
    const { wrapper } = createTestWrapper()
    const { result } = renderHook(() => useWithdrawalConfig(), { wrapper })

    const config = result.current.currentConfig
    expect(config.withdrawalReturnMode).toBe('random')
    expect(config.withdrawalAverageReturn).toBe(7)
    expect(config.withdrawalStandardDeviation).toBe(12)
    expect(config.useSegmentedWithdrawal).toBe(false)
    expect(config.useComparisonMode).toBe(false)
    expect(config.useSegmentedComparisonMode).toBe(false)
    expect(config.segmentedComparisonStrategies).toEqual([])
  })

  describe('segmented comparison strategies', () => {
    it('can add a segmented comparison strategy', () => {
      const { updateSpy, wrapper } = createTestWrapper()
      const { result } = renderHook(() => useWithdrawalConfig(), { wrapper })

      const testStrategy: SegmentedComparisonStrategy = {
        id: 'test-strategy',
        name: 'Test Strategy',
        segments: [
          {
            id: 'segment-1',
            name: 'Test Segment',
            startYear: 2024,
            endYear: 2040,
            strategy: '4prozent',
            withdrawalFrequency: 'yearly',
            returnConfig: {
              mode: 'fixed',
              fixedRate: 0.05,
            },
            inflationConfig: {
              inflationRate: 0.02,
            },

            steuerReduzierenEndkapital: true,
          },
        ],
      }

      act(() => {
        result.current.addSegmentedComparisonStrategy(testStrategy)
      })

      expect(updateSpy).toHaveBeenCalled()
      const lastCall = updateSpy.mock.calls[updateSpy.mock.calls.length - 1]
      expect(lastCall[0].withdrawalConfig).toEqual(
        expect.objectContaining({
          segmentedComparisonStrategies: [testStrategy],
        }),
      )
    })

    it('can update a segmented comparison strategy', () => {
      const { updateSpy, wrapper } = createTestWrapper()
      const { result } = renderHook(() => useWithdrawalConfig(), { wrapper })

      act(() => {
        result.current.updateSegmentedComparisonStrategy('test-strategy', {
          name: 'Updated Name',
        })
      })

      expect(updateSpy).toHaveBeenCalled()
    })

    it('can remove a segmented comparison strategy', () => {
      const { updateSpy, wrapper } = createTestWrapper()
      const { result } = renderHook(() => useWithdrawalConfig(), { wrapper })

      act(() => {
        result.current.removeSegmentedComparisonStrategy('test-strategy')
      })

      expect(updateSpy).toHaveBeenCalled()
    })

    it('handles undefined segmentedComparisonStrategies gracefully', () => {
      const { updateSpy, wrapper } = createTestWrapper()
      const { result } = renderHook(() => useWithdrawalConfig(), { wrapper })

      // These operations should not throw even if the array is undefined
      expect(() => {
        act(() => {
          result.current.updateSegmentedComparisonStrategy('non-existent', { name: 'Updated' })
        })
      }).not.toThrow()

      expect(() => {
        act(() => {
          result.current.removeSegmentedComparisonStrategy('non-existent')
        })
      }).not.toThrow()

      // Both calls should have been made
      expect(updateSpy).toHaveBeenCalledTimes(2)
    })

    it('helper functions exist and are callable', () => {
      const { wrapper } = createTestWrapper()
      const { result } = renderHook(() => useWithdrawalConfig(), { wrapper })

      // Test that all helper functions exist
      expect(typeof result.current.addSegmentedComparisonStrategy).toBe('function')
      expect(typeof result.current.updateSegmentedComparisonStrategy).toBe('function')
      expect(typeof result.current.removeSegmentedComparisonStrategy).toBe('function')

      // Test that they can be called without errors
      expect(() => {
        act(() => {
          result.current.addSegmentedComparisonStrategy({
            id: 'test',
            name: 'Test',
            segments: [],
          })
        })
      }).not.toThrow()
    })
  })
})
