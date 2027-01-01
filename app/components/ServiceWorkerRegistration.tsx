'use client'

import { useEffect } from 'react'

export default function ServiceWorkerRegistration() {
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return

    const buildVersion = process.env.NEXT_PUBLIC_PWA_BUILD_VERSION || 'local'
    const workerUrl = `/sw.js?v=${encodeURIComponent(buildVersion)}`
    void navigator.serviceWorker.register(workerUrl, { scope: '/' }).then((registration) => {
      if (registration.waiting) registration.waiting.postMessage({ type: 'SKIP_WAITING' })
      void registration.update()
      registration.addEventListener('updatefound', () => {
        const installing = registration.installing
        installing?.addEventListener('statechange', () => {
          if (installing.state !== 'installed') return
          installing.postMessage({ type: 'SKIP_WAITING' })
        })
      })
    }).catch((error) => {
      console.warn('[pwa] service worker registration failed', error)
    })
  }, [])

  return null
}
