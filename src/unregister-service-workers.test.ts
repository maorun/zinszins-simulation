import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, test, vi, afterEach } from 'vitest'
import { unregisterServiceWorkers } from './unregister-service-workers'

describe('PWA service worker removal', () => {
  const originalServiceWorker = navigator.serviceWorker
  const originalCaches = globalThis.caches

  afterEach(() => {
    Object.defineProperty(navigator, 'serviceWorker', {
      value: originalServiceWorker,
      configurable: true,
    })
    Object.defineProperty(globalThis, 'caches', {
      value: originalCaches,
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

  test('public/sw.js exists as a self-destructing service worker', () => {
    const swPath = path.resolve(__dirname, '../public/sw.js')
    expect(fs.existsSync(swPath)).toBe(true)
    const swContent = fs.readFileSync(swPath, 'utf-8')
    expect(swContent).toContain('skipWaiting')
    expect(swContent).toContain('caches.delete')
    expect(swContent).toContain('registration.unregister')
  })

  test('vercel.json disables caching for index.html and sw.js', () => {
    const vercelConfig = JSON.parse(
      fs.readFileSync(path.resolve(__dirname, '../vercel.json'), 'utf-8'),
    ) as { headers?: Array<{ source: string, headers: Array<{ key: string, value: string }> }> }

    const headerMap = new Map(
      (vercelConfig.headers ?? []).map(entry => [entry.source, entry.headers]),
    )
    expect(headerMap.get('/')?.[0]?.value).toContain('no-cache')
    expect(headerMap.get('/index.html')?.[0]?.value).toContain('no-cache')
    expect(headerMap.get('/sw.js')?.[0]?.value).toContain('no-cache')
    expect(headerMap.get('/assets/(.*)')?.[0]?.value).toContain('immutable')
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

  test('unregisterServiceWorkers clears legacy CacheStorage entries', async () => {
    const keys = vi.fn().mockResolvedValue(['workbox-precache-v2', 'runtime-cache'])
    const deleteCache = vi.fn().mockResolvedValue(true)

    Object.defineProperty(globalThis, 'caches', {
      value: { keys, delete: deleteCache },
      configurable: true,
    })
    Object.defineProperty(navigator, 'serviceWorker', {
      value: undefined,
      configurable: true,
    })

    await unregisterServiceWorkers()

    expect(keys).toHaveBeenCalledTimes(1)
    expect(deleteCache).toHaveBeenCalledWith('workbox-precache-v2')
    expect(deleteCache).toHaveBeenCalledWith('runtime-cache')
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
