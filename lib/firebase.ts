import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app'
import {
  getAnalytics,
  isSupported,
  setAnalyticsCollectionEnabled,
  type Analytics,
} from 'firebase/analytics'
import { getMessaging, isSupported as isMessagingSupported, type Messaging } from 'firebase/messaging'

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || '',
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || 'koombo-3ae09.firebaseapp.com',
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'koombo-3ae09',
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || 'koombo-3ae09.firebasestorage.app',
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || '619060698929',
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || '1:619060698929:web:6a2d5ccb5ffcb6aeb51a10',
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID || 'G-BQPX9SLEEG',
}

let analyticsPromise: Promise<Analytics | null> | null = null
let messagingPromise: Promise<Messaging | null> | null = null

function getFirebaseApp(): FirebaseApp | null {
  if (!firebaseConfig.apiKey) return null
  return getApps().length ? getApp() : initializeApp(firebaseConfig)
}

export async function setFirebaseAnalyticsEnabled(enabled: boolean) {
  if (typeof window === 'undefined') return

  if (!enabled) {
    if (analyticsPromise) {
      const analytics = await analyticsPromise
      if (analytics) setAnalyticsCollectionEnabled(analytics, false)
    }
    return
  }

  if (!firebaseConfig.apiKey) return

  analyticsPromise ??= isSupported()
    .then((supported) => {
      const app = getFirebaseApp()
      return supported && app ? getAnalytics(app) : null
    })
    .catch(() => null)

  const analytics = await analyticsPromise
  if (analytics) setAnalyticsCollectionEnabled(analytics, true)
}

export async function getFirebaseMessagingClient() {
  if (typeof window === 'undefined') return null
  if (!firebaseConfig.apiKey) return null
  messagingPromise ??= isMessagingSupported()
    .then((supported) => {
      const app = getFirebaseApp()
      return supported && app ? getMessaging(app) : null
    })
    .catch(() => null)
  return messagingPromise
}

export async function getSellerFcmToken(serviceWorkerRegistration: ServiceWorkerRegistration) {
  if (!firebaseConfig.apiKey) throw new Error('Firebase Web API key is not configured for the Koombo Firebase project.')
  const vapidKey = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY || ''
  if (!vapidKey) throw new Error('Firebase web push key is not configured.')
  const messaging = await getFirebaseMessagingClient()
  if (!messaging) throw new Error('Firebase messaging is not supported by this browser.')
  const { getToken } = await import('firebase/messaging')
  return getToken(messaging, { vapidKey, serviceWorkerRegistration })
}