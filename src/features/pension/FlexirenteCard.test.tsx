import type { ReactElement } from 'react'
import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { HideableSection } from '~/components/ui/hideable-section'
import { DashboardPreferencesProvider } from '~/contexts/DashboardPreferencesProvider'
import { FlexirenteCard } from './FlexirenteCard'

function renderWithProvider(ui: ReactElement) {
  return render(<DashboardPreferencesProvider>{ui}</DashboardPreferencesProvider>)
}

describe('FlexirenteCard', () => {
  it('renders header and expands to show +12.0% default deferral bonus', () => {
    renderWithProvider(<FlexirenteCard />)
    fireEvent.click(screen.getByText('Flexirente & Rentenaufschub (§ 77 SGB VI)'))

    expect(screen.getByText('+12.0 %')).toBeInTheDocument()
    expect(screen.getByText('Bruttorente nach Aufschub')).toBeInTheDocument()
    expect(screen.getByText('Nettorente (§ 22 EStG)')).toBeInTheDocument()
  })

  it('reduces effective bonus when partial pension share is set to 50%', () => {
    renderWithProvider(<FlexirenteCard />)
    fireEvent.click(screen.getByText('Flexirente & Rentenaufschub (§ 77 SGB VI)'))

    const shareInput = screen.getByLabelText('Teilrente während Aufschub (%)')
    fireEvent.change(shareInput, { target: { value: '50' } })

    expect(screen.getByText('+6.0 %')).toBeInTheDocument()
  })

  it('supports hiding inside HideableSection without duplicate hide buttons', () => {
    renderWithProvider(
      <HideableSection id="pension-flexirente" title="Flexirente & Rentenaufschub (§ 77 SGB VI)">
        <FlexirenteCard />
      </HideableSection>,
    )

    const hideButtons = screen.getAllByRole('button', { name: /ausblenden/i })
    expect(hideButtons).toHaveLength(1)

    fireEvent.click(hideButtons[0])
    expect(screen.queryByText('Flexirente & Rentenaufschub (§ 77 SGB VI)')).not.toBeInTheDocument()
  })
})
