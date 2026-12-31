import type { ReactElement } from 'react'
import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { HideableSection } from '~/components/ui/hideable-section'
import { DashboardPreferencesProvider } from '~/contexts/DashboardPreferencesProvider'
import { WohnungsbaupraemieCard } from './WohnungsbaupraemieCard'

function renderWithProvider(ui: ReactElement) {
  return render(<DashboardPreferencesProvider>{ui}</DashboardPreferencesProvider>)
}

describe('WohnungsbaupraemieCard', () => {
  it('renders header and expands to show default 70 EUR annual bonus', () => {
    renderWithProvider(<WohnungsbaupraemieCard />)

    const trigger = screen.getByText('Wohnungsbauprämie (§ 2 WoPG)')
    fireEvent.click(trigger)

    expect(screen.getByText('Jährliche Wohnungsbauprämie')).toBeInTheDocument()
    expect(screen.getByText('70,00 €')).toBeInTheDocument()
    expect(screen.getByText(/Förderberechtigt: 10 % Prämie/)).toBeInTheDocument()
  })

  it('updates bonus when switching to couple filing and increasing savings', () => {
    renderWithProvider(<WohnungsbaupraemieCard />)
    fireEvent.click(screen.getByText('Wohnungsbauprämie (§ 2 WoPG)'))

    const savingsInput = screen.getByLabelText('Jährliche Sparleistung (€)')
    fireEvent.change(savingsInput, { target: { value: '1400' } })

    const coupleSwitch = screen.getByRole('switch')
    fireEvent.click(coupleSwitch)

    expect(screen.getByText('140,00 €')).toBeInTheDocument()
  })

  it('shows ineligibility message when income exceeds limit', () => {
    renderWithProvider(<WohnungsbaupraemieCard />)
    fireEvent.click(screen.getByText('Wohnungsbauprämie (§ 2 WoPG)'))

    const incomeInput = screen.getByLabelText('Zu versteuerndes Einkommen (€)')
    fireEvent.change(incomeInput, { target: { value: '50000' } })

    expect(screen.getByText(/Einkommensgrenze überschritten/)).toBeInTheDocument()
    expect(screen.getAllByText('0,00 €')).toHaveLength(2)
  })

  it('supports hiding inside HideableSection without duplicate hide buttons', () => {
    renderWithProvider(
      <HideableSection id="wohnungsbaupraemie" title="Wohnungsbauprämie (§ 2 WoPG)">
        <WohnungsbaupraemieCard />
      </HideableSection>,
    )

    const hideButtons = screen.getAllByRole('button', { name: /ausblenden/i })
    expect(hideButtons).toHaveLength(1)

    fireEvent.click(hideButtons[0])
    expect(screen.queryByText('Wohnungsbauprämie (§ 2 WoPG)')).not.toBeInTheDocument()
  })
})
