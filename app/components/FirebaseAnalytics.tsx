'use client'

import { useEffect } from 'react'
import { onMessage } from 'firebase/messaging'
import { setFirebaseAnalyticsEnabled } from '../../lib/firebase'
import { getFirebaseMessagingClient } from '../../lib/firebase'
import { useCookieConsent } from './cookies/CookieConsentProvider'

export default function FirebaseAnalytics() {
  const { isReady, categories } = useCookieConsent()

  useEffect(() => {
    if (isReady) void setFirebaseAnalyticsEnabled(categories.analytics)
  }, [categories.analytics, isReady])

  useEffect(() => {
    let unsubscribe: (() => void) | undefined
    let active = true
    void getFirebaseMessagingClient().then((messaging) => {
      if (!messaging || !active) return
      unsubscribe = onMessage(messaging, (payload) => {
        const data = payload.data || {}
        const title = String(data.title || payload.notification?.title || 'Koombo Seller').slice(0, 100)
        const path = typeof data.url === 'string' && data.url.startsWith('/') && !data.url.startsWith('//') ? data.url : '/'
        void navigator.serviceWorker.ready.then((registration) => registration.showNotification(title, {
          body: String(data.body || payload.notification?.body || 'You have an update from Koombo.').slice(0, 180),
          icon: '/pwa-192.png',
          badge: '/pwa-192.png',
          tag: String(data.tag || `koombo-${Date.now()}`).slice(0, 120),
          data: { path },
        }))
      })
    })
    return () => {
      active = false
      unsubscribe?.()
    }
  }, [])

  return null
}