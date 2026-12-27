import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, test, vi, afterEach } from 'vitest'
import { unregisterServiceWorkers } from './unregister-service-workers'

describe('PWA service worker removal', () => {
  const originalServiceWorker = navigator.serviceWorker

  afterEach(() => {
    Object.defineProperty(navigator, 'serviceWorker', {
      value: originalServiceWorker,
      configurable: true,
    })
    vi.restoreAllMocks()
  })

  test('main.tsx does not import pwa.ts and src/pwa.ts is removed', () => {
    const mainContent = fs.readFileSync(path.resolve(__dirname, 'main.tsx'), 'utf-8')
    expect(mainContent).not.toMatch(/pwa\.ts/)
    expect(mainContent).not.toMatch(/virtual:pwa-register/)
    expect(fs.existsSync(path.resolve(__dirname, 'pwa.ts'))).toBe(false)
  })

  test('unregisterServiceWorkers unregisters all existing service worker registrations', async () => {
    const unregisterA = vi.fn().mockResolvedValue(true)
    const unregisterB = vi.fn().mockResolvedValue(true)
    const getRegistrations = vi.fn().mockResolvedValue([
      { unregister: unregisterA },
      { unregister: unregisterB },
    ])

    Object.defineProperty(navigator, 'serviceWorker', {
      value: { getRegistrations },
      configurable: true,
    })

    await unregisterServiceWorkers()

    expect(getRegistrations).toHaveBeenCalledTimes(1)
    expect(unregisterA).toHaveBeenCalledTimes(1)
    expect(unregisterB).toHaveBeenCalledTimes(1)
  })

  test('unregisterServiceWorkers handles missing serviceWorker API gracefully', async () => {
    Object.defineProperty(navigator, 'serviceWorker', {
      value: undefined,
      configurable: true,
    })

    await expect(unregisterServiceWorkers()).resolves.toBeUndefined()
  })

  test('unregisterServiceWorkers handles getRegistrations errors gracefully', async () => {
    const getRegistrations = vi.fn().mockRejectedValue(new Error('SecurityError'))

    Object.defineProperty(navigator, 'serviceWorker', {
      value: { getRegistrations },
      configurable: true,
    })

    await expect(unregisterServiceWorkers()).resolves.toBeUndefined()
  })
})
