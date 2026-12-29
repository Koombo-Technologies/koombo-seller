'use client'

import { useEffect, useState } from 'react'

export default function ServiceWorkerRegistration() {
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(null)
  const [updateAvailable, setUpdateAvailable] = useState(false)

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return

    const showWaitingUpdate = (worker: ServiceWorker | null) => {
      if (worker && navigator.serviceWorker.controller) {
        setWaitingWorker(worker)
        setUpdateAvailable(true)
      }
    }

    const buildVersion = process.env.NEXT_PUBLIC_PWA_BUILD_VERSION || 'local'
    const workerUrl = `/sw.js?v=${encodeURIComponent(buildVersion)}`
    void navigator.serviceWorker.register(workerUrl, { scope: '/' }).then((registration) => {
      showWaitingUpdate(registration.waiting)
      void registration.update()
      registration.addEventListener('updatefound', () => {
        const installing = registration.installing
        installing?.addEventListener('statechange', () => {
          if (installing.state !== 'installed') return
          if (navigator.serviceWorker.controller) {
            showWaitingUpdate(registration.waiting || installing)
          } else {
            installing.postMessage({ type: 'SKIP_WAITING' })
          }
        })
      })
    }).catch((error) => {
      console.warn('[pwa] service worker registration failed', error)
    })
  }, [])

  function applyUpdate() {
    if (!waitingWorker) return
    // Reload only after the user accepts the update, not on initial install.
    const controllerChange = () => window.location.reload()
    navigator.serviceWorker.addEventListener('controllerchange', controllerChange, { once: true })
    waitingWorker.postMessage({ type: 'SKIP_WAITING' })
    setUpdateAvailable(false)
  }

  if (!updateAvailable) return null

  return (
    <aside role="status" className="fixed left-4 right-4 top-[calc(env(safe-area-inset-top)+1rem)] z-95 flex max-w-md items-center gap-3 rounded-2xl bg-[#24133F] px-4 py-3 text-white shadow-xl sm:right-auto">
      <p className="m-0 flex-1 text-[13px] leading-5">A Koombo Seller update is ready.</p>
      <button type="button" onClick={applyUpdate} className="min-h-9 shrink-0 rounded-xl border-0 bg-white px-3 text-[12px] font-bold text-[#5420A8]">Update</button>
    </aside>
  )
}
