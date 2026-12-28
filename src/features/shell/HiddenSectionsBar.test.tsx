import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { DashboardPreferencesProvider } from '../../contexts/DashboardPreferencesProvider'
import { CollapsibleCard, CollapsibleCardContent, CollapsibleCardHeader } from '../../components/ui/collapsible-card'
import { HiddenSectionsBar } from './HiddenSectionsBar'

describe('HiddenSectionsBar', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('does not render when no sections or cards are hidden', () => {
    render(
      <DashboardPreferencesProvider>
        <HiddenSectionsBar />
      </DashboardPreferencesProvider>,
    )

    expect(screen.queryByTestId('hidden-sections-bar')).not.toBeInTheDocument()
  })

  it('allows hiding a CollapsibleCard and gradually re-enabling it one by one', () => {
    render(
      <DashboardPreferencesProvider>
        <HiddenSectionsBar />
        <CollapsibleCard hideId="card-a" hideTitle="Bereich A" defaultOpen>
          <CollapsibleCardHeader>Bereich A</CollapsibleCardHeader>
          <CollapsibleCardContent>Inhalt A</CollapsibleCardContent>
        </CollapsibleCard>
        <CollapsibleCard hideId="card-b" hideTitle="Bereich B" defaultOpen>
          <CollapsibleCardHeader>Bereich B</CollapsibleCardHeader>
          <CollapsibleCardContent>Inhalt B</CollapsibleCardContent>
        </CollapsibleCard>
      </DashboardPreferencesProvider>,
    )

    const hideButtons = screen.getAllByRole('button', { name: 'Bereich ausblenden' })
    fireEvent.click(hideButtons[0])
    fireEvent.click(screen.getByRole('button', { name: 'Bereich ausblenden' }))

    expect(screen.queryByText('Inhalt A')).not.toBeInTheDocument()
    expect(screen.queryByText('Inhalt B')).not.toBeInTheDocument()
    expect(screen.getByTestId('hidden-sections-bar')).toHaveTextContent('Ausgeblendet (2):')

    // Re-enable only Bereich A
    fireEvent.click(screen.getByRole('button', { name: 'Bereich A' }))
    expect(screen.getByText('Inhalt A')).toBeInTheDocument()
    expect(screen.queryByText('Inhalt B')).not.toBeInTheDocument()

    // Re-enable remaining via Alle einblenden
    fireEvent.click(screen.getByRole('button', { name: 'Alle einblenden' }))
    expect(screen.getByText('Inhalt B')).toBeInTheDocument()
    expect(screen.queryByTestId('hidden-sections-bar')).not.toBeInTheDocument()
  })
})
