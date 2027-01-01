import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { DynamicSpendingConfiguration } from './DynamicSpendingConfiguration'
import { getDefaultDynamicSpendingConfig } from '@domain/dynamic-spending'

describe('DynamicSpendingConfiguration', () => {
  const defaultProps = {
    config: { ...getDefaultDynamicSpendingConfig(1957, 48000), enabled: false },
    onChange: vi.fn(),
    retirementStartYear: 2024,
    retirementEndYear: 2054,
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('Large Expenses', () => {
    it('should show empty state when no expenses', () => {
      const enabledConfig = { ...defaultProps.config, enabled: true }
      render(<DynamicSpendingConfiguration {...defaultProps} config={enabledConfig} />)

      expect(screen.getByText('Keine Großausgaben definiert. Klicken Sie "Hinzufügen" oben.')).toBeInTheDocument()
    })

    it('should add new expense when clicking add button', async () => {
      const user = userEvent.setup()
      const enabledConfig = { ...defaultProps.config, enabled: true }
      render(<DynamicSpendingConfiguration {...defaultProps} config={enabledConfig} />)

      const addButton = screen.getByRole('button', { name: /Hinzufügen/ })
      await user.click(addButton)

      expect(defaultProps.onChange).toHaveBeenCalled()
      const lastCall = defaultProps.onChange.mock.calls[defaultProps.onChange.mock.calls.length - 1][0]
      expect(lastCall.largeExpenses).toHaveLength(1)
      expect(lastCall.largeExpenses[0]).toEqual({
        year: 2029, // retirementStartYear + 5
        amount: 10000,
        description: 'Neue Ausgabe',
        category: 'sonstiges',
      })
    })

    it('should display expense when present', () => {
      const enabledConfig = {
        ...defaultProps.config,
        enabled: true,
        largeExpenses: [
          {
            year: 2030,
            amount: 25000,
            description: 'Weltreise',
            category: 'reise' as const,
          },
        ],
      }
      render(<DynamicSpendingConfiguration {...defaultProps} config={enabledConfig} />)

      expect(screen.getAllByText('Reise').length).toBeGreaterThan(0)
      expect(screen.getByDisplayValue('25000')).toBeInTheDocument()
      expect(screen.getByDisplayValue('Weltreise')).toBeInTheDocument()
    })

    it('should remove expense when clicking delete button', async () => {
      const user = userEvent.setup()
      const enabledConfig = {
        ...defaultProps.config,
        enabled: true,
        largeExpenses: [
          {
            year: 2030,
            amount: 25000,
            description: 'Weltreise',
            category: 'reise' as const,
          },
        ],
      }
      render(<DynamicSpendingConfiguration {...defaultProps} config={enabledConfig} />)

      const deleteButton = screen.getByRole('button', { name: '' }) // Trash icon button
      await user.click(deleteButton)

      expect(defaultProps.onChange).toHaveBeenCalled()
      const lastCall = defaultProps.onChange.mock.calls[defaultProps.onChange.mock.calls.length - 1][0]
      expect(lastCall.largeExpenses).toHaveLength(0)
    })

    it('should update expense year', () => {
      const enabledConfig = {
        ...defaultProps.config,
        enabled: true,
        largeExpenses: [
          {
            year: 2030,
            amount: 25000,
            description: 'Weltreise',
            category: 'reise' as const,
          },
        ],
      }
      render(<DynamicSpendingConfiguration {...defaultProps} config={enabledConfig} />)

      const yearInput = screen.getByDisplayValue('2030')
      fireEvent.change(yearInput, { target: { value: '2035' } })

      expect(defaultProps.onChange).toHaveBeenCalled()
      const lastCall = defaultProps.onChange.mock.calls[defaultProps.onChange.mock.calls.length - 1][0]
      expect(lastCall.largeExpenses[0].year).toBe(2035)
    })

    it('should update expense amount', () => {
      const enabledConfig = {
        ...defaultProps.config,
        enabled: true,
        largeExpenses: [
          {
            year: 2030,
            amount: 25000,
            description: 'Weltreise',
            category: 'reise' as const,
          },
        ],
      }
      render(<DynamicSpendingConfiguration {...defaultProps} config={enabledConfig} />)

      const amountInput = screen.getByDisplayValue('25000')
      fireEvent.change(amountInput, { target: { value: '30000' } })

      expect(defaultProps.onChange).toHaveBeenCalled()
      const lastCall = defaultProps.onChange.mock.calls[defaultProps.onChange.mock.calls.length - 1][0]
      expect(lastCall.largeExpenses[0].amount).toBe(30000)
    })

    it('should update expense description', () => {
      const enabledConfig = {
        ...defaultProps.config,
        enabled: true,
        largeExpenses: [
          {
            year: 2030,
            amount: 25000,
            description: 'Weltreise',
            category: 'reise' as const,
          },
        ],
      }
      render(<DynamicSpendingConfiguration {...defaultProps} config={enabledConfig} />)

      const descriptionInput = screen.getByDisplayValue('Weltreise')
      fireEvent.change(descriptionInput, { target: { value: 'Kreuzfahrt' } })

      expect(defaultProps.onChange).toHaveBeenCalled()
      const lastCall = defaultProps.onChange.mock.calls[defaultProps.onChange.mock.calls.length - 1][0]
      expect(lastCall.largeExpenses[0].description).toBe('Kreuzfahrt')
    })

    it('should update expense category', () => {
      const enabledConfig = {
        ...defaultProps.config,
        enabled: true,
        largeExpenses: [
          {
            year: 2030,
            amount: 25000,
            description: 'Weltreise',
            category: 'reise' as const,
          },
        ],
      }
      render(<DynamicSpendingConfiguration {...defaultProps} config={enabledConfig} />)

      const categorySelect = screen.getByDisplayValue('Reise')
      fireEvent.change(categorySelect, { target: { value: 'auto' } })

      expect(defaultProps.onChange).toHaveBeenCalled()
      const lastCall = defaultProps.onChange.mock.calls[defaultProps.onChange.mock.calls.length - 1][0]
      expect(lastCall.largeExpenses[0].category).toBe('auto')
    })

    it('should display all expense categories', () => {
      const enabledConfig = {
        ...defaultProps.config,
        enabled: true,
        largeExpenses: [
          {
            year: 2030,
            amount: 25000,
            description: 'Test',
            category: 'reise' as const,
          },
        ],
      }
      render(<DynamicSpendingConfiguration {...defaultProps} config={enabledConfig} />)

      const categorySelect = screen.getByDisplayValue('Reise')
      const options = categorySelect.querySelectorAll('option')

      expect(options).toHaveLength(6)
      expect(Array.from(options).map((o) => o.textContent)).toEqual([
        'Reise',
        'Renovierung',
        'Auto',
        'Gesundheit',
        'Familie',
        'Sonstiges',
      ])
    })

    it('should handle multiple expenses', () => {
      const enabledConfig = {
        ...defaultProps.config,
        enabled: true,
        largeExpenses: [
          {
            year: 2030,
            amount: 25000,
            description: 'Weltreise',
            category: 'reise' as const,
          },
          {
            year: 2035,
            amount: 15000,
            description: 'Neues Auto',
            category: 'auto' as const,
          },
        ],
      }
      render(<DynamicSpendingConfiguration {...defaultProps} config={enabledConfig} />)

      expect(screen.getAllByText('Reise').length).toBeGreaterThan(0)
      expect(screen.getAllByText('Auto').length).toBeGreaterThan(0)
      expect(screen.getByDisplayValue('Weltreise')).toBeInTheDocument()
      expect(screen.getByDisplayValue('Neues Auto')).toBeInTheDocument()
    })
  })

})
