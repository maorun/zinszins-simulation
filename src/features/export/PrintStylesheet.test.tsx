import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fireEvent, render, screen } from '@testing-library/react'
import { BrowserRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import { HideableSection } from '../../components/ui/hideable-section'
import { DashboardPreferencesProvider } from '../../contexts/DashboardPreferencesProvider'
import Header from '../shell/Header'
import { HiddenSectionsBar } from '../shell/HiddenSectionsBar'

describe('Print-friendly report stylesheet', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('defines @media print rules with light background, dark text, and break-inside: avoid in src/index.css', () => {
    const css = readFileSync(resolve(process.cwd(), 'src/index.css'), 'utf-8')

    expect(css).toContain('@media print')
    expect(css).toContain('#ffffff')
    expect(css).toContain('#111827')
    expect(css).toContain('break-inside: avoid')
    expect(css).toContain('page-break-inside: avoid')
    expect(css).toContain('.no-print')
    expect(css).toContain('box-shadow: none')
  })

  it('marks Header action controls with print:hidden', () => {
    render(
      <BrowserRouter>
        <Header />
      </BrowserRouter>,
    )

    const glossarButton = screen.getByRole('button', { name: 'Zum Finanzglossar' })
    const actionsContainer = glossarButton.closest('div')
    expect(actionsContainer).toHaveClass('print:hidden')
  })

  it('marks HiddenSectionsBar with print:hidden', () => {
    render(
      <DashboardPreferencesProvider>
        <HiddenSectionsBar />
        <HideableSection id="sample-card" title="Beispielkarte">
          <div>Inhalt</div>
        </HideableSection>
      </DashboardPreferencesProvider>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Beispielkarte ausblenden' }))

    expect(screen.getByTestId('hidden-sections-bar')).toHaveClass('print:hidden')
  })

  it('marks HideableSection hide button with print:hidden', () => {
    render(
      <DashboardPreferencesProvider>
        <HideableSection id="sample-card" title="Beispielkarte">
          <div>Inhalt</div>
        </HideableSection>
      </DashboardPreferencesProvider>,
    )

    const hideButton = screen.getByRole('button', { name: 'Beispielkarte ausblenden' })
    expect(hideButton).toHaveClass('print:hidden')
  })
})
