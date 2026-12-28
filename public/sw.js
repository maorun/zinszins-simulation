globalThis.addEventListener('install', () => {
  globalThis.skipWaiting()
})

globalThis.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      if (globalThis.caches) {
        const cacheNames = await globalThis.caches.keys()
        await Promise.all(cacheNames.map((name) => globalThis.caches.delete(name)))
      }

      if (globalThis.registration) {
        await globalThis.registration.unregister()
      }

      if (globalThis.clients) {
        const windowClients = await globalThis.clients.matchAll({ type: 'window' })
        await Promise.all(
          windowClients.map((client) =>
            typeof client.navigate === 'function' ? client.navigate(client.url) : Promise.resolve(),
          ),
        )
      }
    })(),
  )
})
