'use client'

import { useEffect } from 'react'

export default function ServiceWorkerRegistration() {
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return

    if (process.env.NODE_ENV !== 'production') {
      const clearDevelopmentPwaState = async () => {
        const controllerUrl = navigator.serviceWorker.controller?.scriptURL
        const controlledBySellerWorker = controllerUrl ? (() => {
          const scriptUrl = new URL(controllerUrl)
          return scriptUrl.origin === location.origin && scriptUrl.pathname === '/sw.js'
        })() : false
        const registrations = await navigator.serviceWorker.getRegistrations()
        await Promise.all(registrations.filter((registration) => {
          const scriptUrl = new URL(registration.active?.scriptURL || registration.waiting?.scriptURL || registration.installing?.scriptURL || location.href)
          return scriptUrl.origin === location.origin && scriptUrl.pathname === '/sw.js'
        }).map((registration) => registration.unregister()))

        if ('caches' in window) {
          const cacheNames = await caches.keys()
          await Promise.all(cacheNames.filter((name) => name.startsWith('koombo-seller-')).map((name) => caches.delete(name)))
        }

        if (controlledBySellerWorker) {
          const reloadKey = 'koombo-seller-dev-worker-cleared'
          if (!sessionStorage.getItem(reloadKey)) {
            sessionStorage.setItem(reloadKey, '1')
            location.reload()
            return
          }
          sessionStorage.removeItem(reloadKey)
        }
      }

      void clearDevelopmentPwaState().catch((error) => {
        console.warn('[pwa] development cleanup failed', error)
      })
      return
    }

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
