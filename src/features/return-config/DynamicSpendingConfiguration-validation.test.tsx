import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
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

  describe('Validation', () => {
    it('should display validation errors', () => {
      const invalidConfig = {
        ...defaultProps.config,
        enabled: true,
        baseAnnualSpending: -1000, // Invalid: negative
        birthYear: 1800, // Invalid: too old
      }
      render(<DynamicSpendingConfiguration {...defaultProps} config={invalidConfig} />)

      expect(screen.getByText('Basis-Jahresausgaben müssen größer als 0 sein')).toBeInTheDocument()
      expect(screen.getByText('Geburtsjahr muss zwischen 1900 und 2100 liegen')).toBeInTheDocument()
    })

    it('should display phase configuration errors', () => {
      const invalidConfig = {
        ...defaultProps.config,
        enabled: true,
        phaseConfig: {
          goGoStartAge: 75,
          slowGoStartAge: 70, // Invalid: before go-go
          noGoStartAge: 65, // Invalid: before slow-go
          goGoMultiplier: 1.0,
          slowGoMultiplier: 0.75,
          noGoMultiplier: 0.6,
        },
      }
      render(<DynamicSpendingConfiguration {...defaultProps} config={invalidConfig} />)

      expect(screen.getByText('Slow-Go-Phase muss nach Go-Go-Phase beginnen')).toBeInTheDocument()
      expect(screen.getByText('No-Go-Phase muss nach Slow-Go-Phase beginnen')).toBeInTheDocument()
    })

    it('should display medical cost validation errors', () => {
      const invalidConfig = {
        ...defaultProps.config,
        enabled: true,
        medicalCostConfig: {
          enabled: true,
          baseMedicalCosts: -100, // Invalid: negative
          medicalInflationRate: 0.6, // Invalid: too high
          accelerationAge: 55, // Invalid: too young
          acceleratedRate: 0.8, // Invalid: too high
        },
      }
      render(<DynamicSpendingConfiguration {...defaultProps} config={invalidConfig} />)

      expect(screen.getByText('Basis-Gesundheitskosten können nicht negativ sein')).toBeInTheDocument()
      expect(screen.getByText('Medizinische Inflationsrate muss zwischen -10% und 50% liegen')).toBeInTheDocument()
      expect(screen.getByText('Beschleunigungsalter muss zwischen 60 und 100 liegen')).toBeInTheDocument()
    })

    it('should display large expense validation errors', () => {
      const invalidConfig = {
        ...defaultProps.config,
        enabled: true,
        largeExpenses: [
          {
            year: 1999, // Invalid: too old
            amount: -5000, // Invalid: negative
            description: '', // Invalid: empty
            category: 'reise' as const,
          },
        ],
      }
      render(<DynamicSpendingConfiguration {...defaultProps} config={invalidConfig} />)

      expect(screen.getByText('Großausgabe 1: Jahr muss zwischen 2000 und 2150 liegen')).toBeInTheDocument()
      expect(screen.getByText('Großausgabe 1: Betrag muss größer als 0 sein')).toBeInTheDocument()
      expect(screen.getByText('Großausgabe 1: Beschreibung erforderlich')).toBeInTheDocument()
    })

    it('should not show preview button when there are validation errors', () => {
      const invalidConfig = {
        ...defaultProps.config,
        enabled: true,
        baseAnnualSpending: -1000,
      }
      render(<DynamicSpendingConfiguration {...defaultProps} config={invalidConfig} />)

      expect(screen.queryByText('Vorschau anzeigen')).not.toBeInTheDocument()
    })
  })

  describe('Preview Functionality', () => {
    it('should show preview button when no validation errors', () => {
      const validConfig = { ...defaultProps.config, enabled: true }
      render(<DynamicSpendingConfiguration {...defaultProps} config={validConfig} />)

      expect(screen.getByText('Vorschau anzeigen')).toBeInTheDocument()
    })

    it('should toggle preview visibility', async () => {
      const user = userEvent.setup()
      const validConfig = { ...defaultProps.config, enabled: true }
      render(<DynamicSpendingConfiguration {...defaultProps} config={validConfig} />)

      const previewButton = screen.getByText('Vorschau anzeigen')
      await user.click(previewButton)

      expect(screen.getByText('Vorschau ausblenden')).toBeInTheDocument()
      expect(screen.getByText('Durchschnittliche Jahresausgaben')).toBeInTheDocument()
    })

    it('should display summary metrics in preview', async () => {
      const user = userEvent.setup()
      const validConfig = { ...defaultProps.config, enabled: true }
      render(<DynamicSpendingConfiguration {...defaultProps} config={validConfig} />)

      const previewButton = screen.getByText('Vorschau anzeigen')
      await user.click(previewButton)

      expect(screen.getByText('Durchschnittliche Jahresausgaben')).toBeInTheDocument()
      expect(screen.getByText('Go-Go / Slow-Go / No-Go Jahre')).toBeInTheDocument()
      expect(screen.getByText('Gesamt-Ausgaben')).toBeInTheDocument()
    })

    it('should display large expenses total in preview', async () => {
      const user = userEvent.setup()
      const validConfig = {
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
      render(<DynamicSpendingConfiguration {...defaultProps} config={validConfig} />)

      const previewButton = screen.getByText('Vorschau anzeigen')
      await user.click(previewButton)

      expect(screen.getByText(/Großausgaben:/)).toBeInTheDocument()
      expect(screen.getByText((content, element) => {
        return element !== null && content.includes('25.000') && content.includes('€')
      })).toBeInTheDocument()
    })

    it('should display medical costs total in preview', async () => {
      const user = userEvent.setup()
      const validConfig = {
        ...defaultProps.config,
        enabled: true,
        medicalCostConfig: {
          ...defaultProps.config.medicalCostConfig,
          enabled: true,
        },
      }
      render(<DynamicSpendingConfiguration {...defaultProps} config={validConfig} />)

      const previewButton = screen.getByText('Vorschau anzeigen')
      await user.click(previewButton)

      expect(screen.getByText(/Gesamt-Gesundheitskosten:/)).toBeInTheDocument()
    })

    it('should hide preview when clicking hide button', async () => {
      const user = userEvent.setup()
      const validConfig = { ...defaultProps.config, enabled: true }
      render(<DynamicSpendingConfiguration {...defaultProps} config={validConfig} />)

      // Show preview
      const showButton = screen.getByText('Vorschau anzeigen')
      await user.click(showButton)

      // Hide preview
      const hideButton = screen.getByText('Vorschau ausblenden')
      await user.click(hideButton)

      expect(screen.queryByText('Durchschnittliche Jahresausgaben')).not.toBeInTheDocument()
    })
  })

  describe('Accessibility', () => {
    it('should have proper labels for all inputs', () => {
      const enabledConfig = { ...defaultProps.config, enabled: true }
      render(<DynamicSpendingConfiguration {...defaultProps} config={enabledConfig} />)

      // Basic config
      expect(screen.getByLabelText(/Basis-Jahresausgaben/)).toBeInTheDocument()
      expect(screen.getByLabelText('Geburtsjahr')).toBeInTheDocument()
      expect(screen.getByLabelText(/Jährliche Geschenke/)).toBeInTheDocument()

      // Phase config
      expect(screen.getAllByLabelText('Startalter')).toHaveLength(3)
      expect(screen.getAllByLabelText('Ausgaben-Multiplikator (%)')).toHaveLength(3)
    })

    it('should have proper switch roles', () => {
      render(<DynamicSpendingConfiguration {...defaultProps} />)

      const switches = screen.getAllByRole('switch')
      expect(switches.length).toBeGreaterThanOrEqual(1)
    })

    it('should have proper button roles', () => {
      const enabledConfig = { ...defaultProps.config, enabled: true }
      render(<DynamicSpendingConfiguration {...defaultProps} config={enabledConfig} />)

      // Add expense button
      expect(screen.getByRole('button', { name: /Hinzufügen/ })).toBeInTheDocument()

      // Preview button
      expect(screen.getByRole('button', { name: /Vorschau anzeigen/ })).toBeInTheDocument()
    })
  })

  describe('Edge Cases', () => {
    it('should handle zero annual spending', () => {
      const config = {
        ...defaultProps.config,
        enabled: true,
        baseAnnualSpending: 0,
      }
      render(<DynamicSpendingConfiguration {...defaultProps} config={config} />)

      expect(screen.getByText('Basis-Jahresausgaben müssen größer als 0 sein')).toBeInTheDocument()
    })

    it('should handle extreme birth years', () => {
      const config = {
        ...defaultProps.config,
        enabled: true,
        birthYear: 2200,
      }
      render(<DynamicSpendingConfiguration {...defaultProps} config={config} />)

      expect(screen.getByText('Geburtsjahr muss zwischen 1900 und 2100 liegen')).toBeInTheDocument()
    })

    it('should handle multiple validation errors simultaneously', () => {
      const config = {
        ...defaultProps.config,
        enabled: true,
        baseAnnualSpending: -1000,
        birthYear: 1800,
        annualGifts: -500,
      }
      render(<DynamicSpendingConfiguration {...defaultProps} config={config} />)

      expect(screen.getByText('Basis-Jahresausgaben müssen größer als 0 sein')).toBeInTheDocument()
      expect(screen.getByText('Geburtsjahr muss zwischen 1900 und 2100 liegen')).toBeInTheDocument()
      expect(screen.getByText('Jährliche Geschenke/Spenden können nicht negativ sein')).toBeInTheDocument()
    })

    it('should handle empty large expenses array', () => {
      const config = {
        ...defaultProps.config,
        enabled: true,
        largeExpenses: [],
      }
      render(<DynamicSpendingConfiguration {...defaultProps} config={config} />)

      expect(screen.getByText('Keine Großausgaben definiert. Klicken Sie "Hinzufügen" oben.')).toBeInTheDocument()
    })
  })
})
