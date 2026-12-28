/// <reference types="@testing-library/jest-dom" />
import type { ReactNode } from 'react'
import { render, screen } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import { SimulationProvider } from '~/contexts/SimulationContext'
import { TaxToolsSection } from './TaxToolsSection'

vi.mock('~/features/tax', async importOriginal => ({
  ...(await importOriginal<typeof import('~/features/tax')>()),
  TaxConfiguration: ({
    planningMode,
    einkommensteuersatz,
    children,
  }: {
    planningMode?: 'individual' | 'couple'
    einkommensteuersatz?: number
    children?: ReactNode
  }) => (
    <div
      data-testid="tax-configuration"
      data-planning-mode={planningMode}
      data-einkommensteuersatz={einkommensteuersatz}
    >
      {children}
    </div>
  ),
}))

describe('TaxToolsSection', () => {
  it('renders TaxConfiguration with planningMode and cross-feature tools', () => {
    render(
      <SimulationProvider>
        <TaxToolsSection planningMode="couple" />
      </SimulationProvider>,
    )

    const taxConfig = screen.getByTestId('tax-configuration')
    expect(taxConfig).toBeInTheDocument()
    expect(taxConfig).toHaveAttribute('data-planning-mode', 'couple')
    expect(taxConfig).toHaveAttribute('data-einkommensteuersatz', '18')
    expect(taxConfig.children.length).toBeGreaterThan(0)
  })
})
