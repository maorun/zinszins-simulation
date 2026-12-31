import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { DashboardPreferencesProvider } from '../../contexts/DashboardPreferencesProvider'
import { CollapsibleCard, CollapsibleCardContent, CollapsibleCardHeader } from './collapsible-card'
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

  it('suppresses duplicate CollapsibleCard hide buttons inside HideableSection', () => {
    render(
      <DashboardPreferencesProvider>
        <HideableSection id="wrapped-card" title="Eingebettete Karte">
          <CollapsibleCard defaultOpen>
            <CollapsibleCardHeader>Eingebettete Karte</CollapsibleCardHeader>
            <CollapsibleCardContent>Karteninhalt</CollapsibleCardContent>
          </CollapsibleCard>
        </HideableSection>
      </DashboardPreferencesProvider>,
    )

    expect(screen.getByText('Karteninhalt')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Eingebettete Karte ausblenden' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Bereich ausblenden' })).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Eingebettete Karte ausblenden' }))
    expect(screen.queryByText('Karteninhalt')).not.toBeInTheDocument()
    const stored = JSON.parse(localStorage.getItem('dashboard-preferences') || '{}')
    expect(stored.hiddenCards).toEqual([{ id: 'wrapped-card', title: 'Eingebettete Karte' }])
  })
})
