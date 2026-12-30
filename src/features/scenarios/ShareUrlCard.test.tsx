import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { SimulationProvider } from '~/contexts/SimulationContext'
import { extractConfigFromSearch, URL_CONFIG_PARAM } from '~/infrastructure/storage/url-config'
import { ShareUrlCard } from './ShareUrlCard'

function renderAndExpand() {
  const result = render(
    <SimulationProvider>
      <ShareUrlCard />
    </SimulationProvider>,
  )
  const trigger = result.container.querySelector('[aria-expanded]')
  if (trigger) {
    fireEvent.click(trigger)
  }
  return result
}

describe('ShareUrlCard', () => {
  const writeTextMock = vi.fn<(text: string) => Promise<void>>()

  beforeEach(() => {
    vi.clearAllMocks()
    writeTextMock.mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: writeTextMock,
      },
    })
  })

  it('generates a valid shareable URL containing encoded configuration', () => {
    renderAndExpand()

    const input = screen.getByLabelText('Teilbarer Konfigurations-Link') as HTMLInputElement
    const generatedUrl = new URL(input.value)

    expect(generatedUrl.searchParams.has(URL_CONFIG_PARAM)).toBe(true)

    const extracted = extractConfigFromSearch(generatedUrl.search)
    expect(extracted).not.toBeNull()
    expect(typeof extracted?.rendite).toBe('number')
    expect(extracted?.startEnd).toHaveLength(2)
    expect(typeof extracted?.steuerlast).toBe('number')
    expect(typeof extracted?.monthlySavings).toBe('number')
  })

  it('copies the shareable URL to the clipboard and shows feedback on click', async () => {
    renderAndExpand()

    const input = screen.getByLabelText('Teilbarer Konfigurations-Link') as HTMLInputElement
    const copyButton = screen.getByRole('button', { name: 'Link kopieren' })

    fireEvent.click(copyButton)

    await waitFor(() => {
      expect(writeTextMock).toHaveBeenCalledTimes(1)
      expect(writeTextMock).toHaveBeenCalledWith(input.value)
      expect(screen.getByText('Kopiert!')).toBeInTheDocument()
      expect(screen.getByRole('status')).toHaveTextContent('Link wurde in die Zwischenablage kopiert.')
    })
  })

  it('shows an error message when clipboard write fails', async () => {
    writeTextMock.mockRejectedValueOnce(new Error('Clipboard denied'))
    renderAndExpand()

    const copyButton = screen.getByRole('button', { name: 'Link kopieren' })
    fireEvent.click(copyButton)

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Zwischenablage nicht verfügbar.')
    })
  })
})
