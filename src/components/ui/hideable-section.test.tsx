import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { DashboardPreferencesProvider } from '../../contexts/DashboardPreferencesProvider'
import { HideableSection } from './hideable-section'

describe('HideableSection', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('renders children directly when outside DashboardPreferencesProvider', () => {
    render(
      <HideableSection id="test-sec" title="Test Bereich">
        <div>Sichtbarer Inhalt</div>
      </HideableSection>,
    )

    expect(screen.getByText('Sichtbarer Inhalt')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Test Bereich ausblenden' })).not.toBeInTheDocument()
  })

  it('hides the section directly when clicking the Ausblenden button and persists to localStorage', () => {
    render(
      <DashboardPreferencesProvider>
        <HideableSection id="test-sec" title="Test Bereich">
          <div>Sichtbarer Inhalt</div>
        </HideableSection>
      </DashboardPreferencesProvider>,
    )

    const hideBtn = screen.getByRole('button', { name: 'Test Bereich ausblenden' })
    fireEvent.click(hideBtn)

    expect(screen.queryByText('Sichtbarer Inhalt')).not.toBeInTheDocument()
    const stored = JSON.parse(localStorage.getItem('dashboard-preferences') || '{}')
    expect(stored.hiddenCards).toEqual([{ id: 'test-sec', title: 'Test Bereich' }])
  })
})
