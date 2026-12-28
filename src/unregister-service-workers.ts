async function clearCacheStorage(): Promise<void> {
  if (typeof caches === 'undefined') {
    return
  }

  try {
    const cacheNames = await caches.keys()
    await Promise.all(cacheNames.map(cacheName => caches.delete(cacheName)))
  } catch {
    // Ignore errors when clearing legacy caches
  }
}

export async function unregisterServiceWorkers(): Promise<void> {
  await clearCacheStorage()

  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator) || !navigator.serviceWorker) {
    return
  }

  try {
    const registrations = await navigator.serviceWorker.getRegistrations()
    await Promise.all(registrations.map(registration => registration.unregister()))
  } catch {
    // Ignore errors when unregistering legacy service workers
  }
}
