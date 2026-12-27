import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi } from 'vitest'
import BlackSwanEventConfiguration from './BlackSwanEventConfiguration'

describe('BlackSwanEventConfiguration Collapsible Interaction', () => {
  it('opens the collapsible when clicking the header and allows selecting a Black Swan event', async () => {
    const user = userEvent.setup()
    const onEventChange = vi.fn()

    render(<BlackSwanEventConfiguration simulationStartYear={2025} onEventChange={onEventChange} />)

    // Initially collapsed: content should not be visible
    expect(screen.queryByText(/Was sind Black Swan Ereignisse\?/)).not.toBeInTheDocument()

    // Click the header trigger to expand
    const headerTrigger = screen.getByText(/🦢 Black Swan Ereignisse/)
    await user.click(headerTrigger)

    // Content should now be visible
    expect(screen.getByText(/Was sind Black Swan Ereignisse\?/)).toBeInTheDocument()

    // Enable Black Swan scenario
    const enableRadio = screen.getByRole('radio', { name: /Aktiviert \(Black Swan Szenario anwenden\)/ })
    await user.click(enableRadio)

    // Select a Black Swan event
    const financialCrisisRadio = screen.getByRole('radio', { name: /Finanzkrise/ })
    await user.click(financialCrisisRadio)

    expect(financialCrisisRadio).toBeChecked()
    expect(onEventChange).toHaveBeenCalled()
    const lastCall = onEventChange.mock.calls[onEventChange.mock.calls.length - 1]
    expect(lastCall[0]).not.toBeNull()
    expect(lastCall[1]).toContain('Finanzkrise')
  })
})
