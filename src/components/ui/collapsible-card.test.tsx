import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, beforeEach } from 'vitest'
import { NestingProvider } from '../../lib/nesting-context'
import { DashboardPreferencesProvider } from '../../contexts/DashboardPreferencesProvider'
import { useDashboardPreferences } from '../../contexts/DashboardPreferencesContext'
import { CollapsibleCard, CollapsibleCardHeader, CollapsibleCardContent } from './collapsible-card'

describe('CollapsibleCard Components - Mobile Touch Targets', () => {
  beforeEach(() => {
    localStorage.clear()
  })
  it('should render collapsible card header with enhanced mobile touch targets', () => {
    render(
      <NestingProvider level={0}>
        <CollapsibleCard>
          <CollapsibleCardHeader>Test Header</CollapsibleCardHeader>
          <CollapsibleCardContent>Test Content</CollapsibleCardContent>
        </CollapsibleCard>
      </NestingProvider>,
    )

    const header = screen.getByText('Test Header')
    const triggerDiv = header.closest('div[class*="cursor-pointer"]')

    expect(triggerDiv).toHaveClass('min-h-[44px]')
    expect(triggerDiv).toHaveClass('sm:min-h-[36px]')
    expect(triggerDiv).toHaveClass('p-3')
    expect(triggerDiv).toHaveClass('sm:p-2')
  })

  it('should have larger chevron icons on mobile', () => {
    render(
      <NestingProvider level={0}>
        <CollapsibleCard>
          <CollapsibleCardHeader>Test Header</CollapsibleCardHeader>
          <CollapsibleCardContent>Test Content</CollapsibleCardContent>
        </CollapsibleCard>
      </NestingProvider>,
    )

    const chevronIcon = document.querySelector('svg[class*="h-5 w-5"]')
    expect(chevronIcon).toHaveClass('h-5')
    expect(chevronIcon).toHaveClass('w-5')
    expect(chevronIcon).toHaveClass('sm:h-4')
    expect(chevronIcon).toHaveClass('sm:w-4')
  })

  it('should have active state styling for better mobile feedback', () => {
    render(
      <NestingProvider level={0}>
        <CollapsibleCard>
          <CollapsibleCardHeader>Test Header</CollapsibleCardHeader>
          <CollapsibleCardContent>Test Content</CollapsibleCardContent>
        </CollapsibleCard>
      </NestingProvider>,
    )

    const header = screen.getByText('Test Header')
    const triggerDiv = header.closest('div[class*="cursor-pointer"]')

    expect(triggerDiv).toHaveClass('active:bg-gray-100')
    expect(triggerDiv).toHaveClass('hover:bg-gray-50')
    expect(triggerDiv).toHaveClass('transition-colors')
  })

  it('should hide card when clicking the hide button inside DashboardPreferencesProvider', () => {
    render(
      <DashboardPreferencesProvider>
        <NestingProvider level={0}>
          <CollapsibleCard hideId="test-card" hideTitle="Test Bereich">
            <CollapsibleCardHeader>Test Bereich</CollapsibleCardHeader>
            <CollapsibleCardContent>Test Content</CollapsibleCardContent>
          </CollapsibleCard>
        </NestingProvider>
      </DashboardPreferencesProvider>,
    )

    expect(screen.getByText('Test Bereich')).toBeInTheDocument()
    const hideButton = screen.getByRole('button', { name: 'Bereich ausblenden' })
    fireEvent.click(hideButton)

    expect(screen.queryByText('Test Bereich')).not.toBeInTheDocument()
    const stored = JSON.parse(localStorage.getItem('dashboard-preferences') || '{}')
    expect(stored.hiddenCards).toEqual([{ id: 'test-card', title: 'Test Bereich' }])
  })

  it('should hide card when its sectionId is marked invisible in DashboardPreferences', () => {
    function SectionToggleHelper() {
      const { updateSectionVisibility } = useDashboardPreferences()
      return (
        <button type="button" onClick={() => updateSectionVisibility('return-configuration', false)}>
          Hide Return Section
        </button>
      )
    }

    render(
      <DashboardPreferencesProvider>
        <SectionToggleHelper />
        <NestingProvider level={0}>
          <CollapsibleCard hideId="return-configuration" hideTitle="Rendite" sectionId="return-configuration">
            <CollapsibleCardHeader>Rendite-Konfiguration</CollapsibleCardHeader>
            <CollapsibleCardContent>Inhalt</CollapsibleCardContent>
          </CollapsibleCard>
        </NestingProvider>
      </DashboardPreferencesProvider>,
    )

    expect(screen.getByText('Rendite-Konfiguration')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Hide Return Section' }))
    expect(screen.queryByText('Rendite-Konfiguration')).not.toBeInTheDocument()
  })

  it('should hide only a nested CollapsibleCard without hiding its parent CollapsibleCard', () => {
    render(
      <DashboardPreferencesProvider>
        <NestingProvider level={0}>
          <CollapsibleCard hideId="parent-card" hideTitle="Oberkategorie" defaultOpen>
            <CollapsibleCardHeader>Oberkategorie</CollapsibleCardHeader>
            <CollapsibleCardContent>
              <CollapsibleCard hideId="child-card" hideTitle="Unterkategorie" defaultOpen>
                <CollapsibleCardHeader>Unterkategorie</CollapsibleCardHeader>
                <CollapsibleCardContent>Unterinhalt</CollapsibleCardContent>
              </CollapsibleCard>
            </CollapsibleCardContent>
          </CollapsibleCard>
        </NestingProvider>
      </DashboardPreferencesProvider>,
    )

    expect(screen.getByText('Oberkategorie')).toBeInTheDocument()
    expect(screen.getByText('Unterkategorie')).toBeInTheDocument()

    const hideButtons = screen.getAllByRole('button', { name: 'Bereich ausblenden' })
    expect(hideButtons).toHaveLength(2)

    // Click the child card's hide button (second one)
    fireEvent.click(hideButtons[1])

    expect(screen.getByText('Oberkategorie')).toBeInTheDocument()
    expect(screen.queryByText('Unterkategorie')).not.toBeInTheDocument()
    const stored = JSON.parse(localStorage.getItem('dashboard-preferences') || '{}')
    expect(stored.hiddenCards).toEqual([{ id: 'child-card', title: 'Unterkategorie' }])
  })

  it('should toggle collapsible card with Enter and Space keys and update aria-expanded', async () => {
    const user = userEvent.setup()

    render(
      <NestingProvider level={0}>
        <CollapsibleCard>
          <CollapsibleCardHeader>Tastatur-Test</CollapsibleCardHeader>
          <CollapsibleCardContent>Versteckter Inhalt</CollapsibleCardContent>
        </CollapsibleCard>
      </NestingProvider>,
    )

    const trigger = screen.getByRole('button', { name: 'Tastatur-Test' })
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByText('Versteckter Inhalt')).not.toBeInTheDocument()

    await user.tab()
    expect(trigger).toHaveFocus()

    await user.keyboard('{Enter}')
    expect(trigger).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByText('Versteckter Inhalt')).toBeVisible()

    await user.keyboard(' ')
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByText('Versteckter Inhalt')).not.toBeInTheDocument()
  })

  it('should reach both the collapsible trigger and the Bereich ausblenden button via Tab', async () => {
    const user = userEvent.setup()

    render(
      <DashboardPreferencesProvider>
        <NestingProvider level={0}>
          <CollapsibleCard hideId="tab-test-card" hideTitle="Tab-Test">
            <CollapsibleCardHeader>Tab-Test</CollapsibleCardHeader>
            <CollapsibleCardContent>Inhalt</CollapsibleCardContent>
          </CollapsibleCard>
        </NestingProvider>
      </DashboardPreferencesProvider>,
    )

    const trigger = screen.getByRole('button', { name: 'Tab-Test' })
    const hideButton = screen.getByRole('button', { name: 'Bereich ausblenden' })

    await user.tab()
    expect(trigger).toHaveFocus()

    await user.tab()
    expect(hideButton).toHaveFocus()
  })
})
