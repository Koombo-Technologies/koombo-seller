'use client'

import { useCallback, useEffect, useState } from 'react'
import { getApiBaseUrl } from '../../lib/auth-config'

type CategoryKey = 'orders' | 'messages' | 'enquiries' | 'productApproval' | 'productRejection' | 'productSold' | 'account' | 'announcements'
type Preferences = Record<CategoryKey, boolean>

const CATEGORIES: { key: CategoryKey; label: string }[] = [
  { key: 'orders', label: 'New orders' },
  { key: 'messages', label: 'Customer messages' },
  { key: 'enquiries', label: 'Product enquiries' },
  { key: 'productApproval', label: 'Product approved' },
  { key: 'productRejection', label: 'Product rejected' },
  { key: 'productSold', label: 'Product sold' },
  { key: 'account', label: 'Important account updates' },
  { key: 'announcements', label: 'Important Koombo announcements' },
]

const DEFAULT_PREFERENCES = Object.fromEntries(CATEGORIES.map(({ key }) => [key, true])) as Preferences
const API = getApiBaseUrl()
const getToken = () => typeof window !== 'undefined' ? localStorage.getItem('seller_token') || localStorage.getItem('token') || '' : ''

function decodeVapidKey(value: string) {
  const normalized = value.replace(/-/g, '+').replace(/_/g, '/')
  const decoded = window.atob(normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '='))
  return Uint8Array.from(decoded, (character) => character.charCodeAt(0))
}

export default function SellerPwaSettings({ promptOnly = false }: { promptOnly?: boolean }) {
  const [permission, setPermission] = useState<NotificationPermission | 'unsupported'>('default')
  const [subscribed, setSubscribed] = useState(false)
  const [preferences, setPreferences] = useState<Preferences>(DEFAULT_PREFERENCES)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('')
  const [promptDismissed, setPromptDismissed] = useState(false)

  const request = useCallback(async (path: string, init: RequestInit = {}) => {
    const response = await fetch(`${API}/api/sellers/auth/notifications${path}`, {
      ...init,
      headers: {
        ...(init.body ? { 'Content-Type': 'application/json' } : {}),
        Authorization: `Bearer ${getToken()}`,
        ...init.headers,
      },
    })
    const result = await response.json().catch(() => ({}))
    if (!response.ok) throw new Error(result.error || 'Could not update notification settings.')
    return result
  }, [])

  useEffect(() => {
    setPermission('Notification' in window ? Notification.permission : 'unsupported')
    setPromptDismissed(localStorage.getItem('koombo-seller-notification-prompt-dismissed') === 'true')

    let active = true
    void Promise.all([
      request('/preferences'),
      'serviceWorker' in navigator && 'PushManager' in window ? navigator.serviceWorker.ready.then((registration) => registration.pushManager.getSubscription()) : Promise.resolve(null),
    ]).then(([preferenceResult, subscription]) => {
      if (!active) return
      setPreferences({ ...DEFAULT_PREFERENCES, ...(preferenceResult.preferences || {}) })
      setSubscribed(Boolean(subscription))
      if (subscription && 'Notification' in window && Notification.permission === 'granted') {
        void request('/subscriptions', { method: 'POST', body: JSON.stringify(subscription.toJSON()) }).catch(() => {
          if (active) setStatus('This device could not reconnect to your notification settings yet.')
        })
      }
    }).catch((error) => {
      if (active) setStatus(error instanceof Error ? error.message : 'Notification settings are temporarily unavailable.')
    })

    return () => {
      active = false
    }
  }, [request])

  async function enablePush() {
    if (!('Notification' in window) || !('serviceWorker' in navigator) || !('PushManager' in window)) {
      setPermission('unsupported')
      setStatus('Push notifications are not supported by this browser.')
      return
    }
    const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || ''
    setBusy(true)
    setStatus('')
    try {
      const permissionResult = Notification.permission === 'default' ? await Notification.requestPermission() : Notification.permission
      setPermission(permissionResult)
      if (permissionResult !== 'granted') {
        setStatus(permissionResult === 'denied'
          ? 'Notifications are blocked in browser settings. Allow them for this site, then try again.'
          : 'Notification permission was not granted.')
        return
      }
      const registration = await navigator.serviceWorker.ready
      if (!publicKey) throw new Error('Web Push is not configured for this deployment. Ask your administrator to set the VAPID public key.')
      const subscription = await registration.pushManager.getSubscription() || await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: decodeVapidKey(publicKey),
        })
      await request('/subscriptions', { method: 'POST', body: JSON.stringify(subscription.toJSON()) })
      setSubscribed(true)
      setStatus('Push notifications are enabled on this device.')
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Could not enable push notifications.')
    } finally {
      setBusy(false)
    }
  }

  async function disablePush() {
    setBusy(true)
    setStatus('')
    try {
      const registration = await navigator.serviceWorker.ready
      const subscription = await registration.pushManager.getSubscription()
      if (subscription) {
        await request('/subscriptions', { method: 'DELETE', body: JSON.stringify({ endpoint: subscription.endpoint }) })
        await subscription.unsubscribe()
      }
      setSubscribed(false)
      setStatus('Push notifications are disabled on this device. Other devices are unchanged.')
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Could not disable push notifications.')
    } finally {
      setBusy(false)
    }
  }

  async function setCategory(key: CategoryKey, enabled: boolean) {
    const next = { ...preferences, [key]: enabled }
    setPreferences(next)
    setStatus('')
    try {
      const result = await request('/preferences', { method: 'PATCH', body: JSON.stringify({ preferences: next }) })
      setPreferences({ ...DEFAULT_PREFERENCES, ...(result.preferences || next) })
    } catch (error) {
      setPreferences(preferences)
      setStatus(error instanceof Error ? error.message : 'Could not save your preferences.')
    }
  }

  if (promptOnly) {
    if (permission !== 'default' || promptDismissed) return null
    return (
      <section className="mx-4 mt-3 rounded-2xl border border-[#D8CCF2] bg-[#F6F1FF] p-4" aria-label="Enable seller notifications">
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-xl" aria-hidden="true">🔔</span>
          <div className="min-w-0 flex-1">
            <h2 className="m-0 text-[15px] font-bold text-[#2B1747]">Stay on top of your shop</h2>
            <p className="mb-0 mt-1 text-[13px] leading-5 text-[#6B6480]">Get important customer and shop updates here, including when Koombo is closed. You choose whether to turn them on.</p>
            {status && <p role="status" className="mb-0 mt-2 text-[12px] leading-5 text-[#5420A8]">{status}</p>}
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" disabled={busy} onClick={() => void enablePush()} className="min-h-10 rounded-xl border-0 bg-[#5420A8] px-4 text-[13px] font-bold text-white disabled:opacity-60">{busy ? 'Please wait…' : 'Enable notifications'}</button>
              <button type="button" onClick={() => { localStorage.setItem('koombo-seller-notification-prompt-dismissed', 'true'); setPromptDismissed(true) }} className="min-h-10 rounded-xl border border-[#D8D0E6] bg-white px-4 text-[13px] font-bold text-[#5420A8]">Not now</button>
            </div>
          </div>
        </div>
      </section>
    )
  }

  return (
    <section className="space-y-4 rounded-3xl bg-white p-4 shadow-[0_6px_24px_rgba(0,0,0,.09)]" aria-labelledby="pwa-settings-title">
      <div>
        <h2 id="pwa-settings-title" className="m-0 text-[17px] font-bold">App & notifications</h2>
        <p className="mb-0 mt-1 text-[13px] leading-5 text-[#6B6480]">Choose which updates can reach this account.</p>
      </div>

      <div className="rounded-2xl border border-[#EEEBF6] p-3">
        <div className="flex items-center justify-between gap-3">
          <div><strong className="block text-[14px]">Push notifications</strong><span className="text-[12px] text-[#6B6480]">{permission === 'denied' ? 'Blocked in browser settings' : subscribed ? 'Enabled on this device' : 'Disabled on this device'}</span></div>
          <button type="button" disabled={busy || permission === 'unsupported'} onClick={() => void (subscribed ? disablePush() : enablePush())} className={`min-h-10.5 shrink-0 rounded-xl px-4 text-[13px] font-bold ${subscribed ? 'border border-[#D8D0E6] bg-white text-[#5420A8]' : 'border-0 bg-[#5420A8] text-white'} disabled:opacity-50`}>
            {busy ? 'Please wait…' : subscribed ? 'Disable' : 'Enable'}
          </button>
        </div>
        {permission === 'denied' && <p className="mb-0 mt-2 text-[12px] leading-5 text-[#6B6480]">Use your browser’s site settings to allow notifications, then return here to enable them.</p>}
      </div>

      <fieldset className="m-0 space-y-1 border-0 p-0">
        <legend className="mb-2 text-[14px] font-bold">Notification preferences</legend>
        {CATEGORIES.map(({ key, label }) => (
          <label key={key} className="flex min-h-10.5 items-center justify-between gap-3 border-b border-[#F1EEF5] py-2 last:border-0">
            <span className="text-[13px] text-[#352A45]">{label}</span>
            <input type="checkbox" checked={Boolean(preferences[key])} onChange={(event) => void setCategory(key, event.target.checked)} className="h-5 w-5 accent-[#5420A8]" />
          </label>
        ))}
      </fieldset>
      {status && <p role="status" className="m-0 text-[13px] leading-5 text-[#5420A8]">{status}</p>}
    </section>
  )
}
