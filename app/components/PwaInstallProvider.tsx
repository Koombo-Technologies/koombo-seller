'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

type InstallContextValue = {
  installAvailable: boolean
  installed: boolean
  isIos: boolean
  guideOpen: boolean
  setGuideOpen: (open: boolean) => void
  install: () => Promise<'accepted' | 'dismissed' | 'unavailable'>
}

const InstallContext = createContext<InstallContextValue | null>(null)

function isStandalone() {
  return window.matchMedia('(display-mode: standalone)').matches ||
    ('standalone' in navigator && Boolean((navigator as Navigator & { standalone?: boolean }).standalone))
}

export function usePwaInstall() {
  const context = useContext(InstallContext)
  if (!context) throw new Error('usePwaInstall must be used within PwaInstallProvider')
  return context
}

export default function PwaInstallProvider({ children }: { children: React.ReactNode }) {
  const [promptEvent, setPromptEvent] = useState<InstallPromptEvent | null>(null)
  const [installed, setInstalled] = useState(false)
  const [isIos, setIsIos] = useState(false)
  const [guideOpen, setGuideOpen] = useState(false)
  const [dismissed, setDismissed] = useState(false)
  const [detectionComplete, setDetectionComplete] = useState(false)

  useEffect(() => {
    const userAgent = navigator.userAgent
    const ios = /iPad|iPhone|iPod/.test(userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
    setIsIos(ios)
    setInstalled(isStandalone())
    setDetectionComplete(true)

    const onDisplayModeChange = () => setInstalled(isStandalone())
    const onBeforeInstallPrompt = (event: Event) => {
      event.preventDefault()
      setPromptEvent(event as InstallPromptEvent)
    }
    const onAppInstalled = () => {
      setPromptEvent(null)
      setInstalled(true)
      setGuideOpen(false)
      setDismissed(false)
    }

    const displayMode = window.matchMedia('(display-mode: standalone)')
    if (displayMode.addEventListener) displayMode.addEventListener('change', onDisplayModeChange)
    else displayMode.addListener(onDisplayModeChange)
    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt)
    window.addEventListener('appinstalled', onAppInstalled)

    return () => {
      if (displayMode.removeEventListener) displayMode.removeEventListener('change', onDisplayModeChange)
      else displayMode.removeListener(onDisplayModeChange)
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt)
      window.removeEventListener('appinstalled', onAppInstalled)
    }
  }, [])

  const install = useCallback(async () => {
    if (!promptEvent) return 'unavailable' as const
    setPromptEvent(null)
    try {
      await promptEvent.prompt()
      const choice = await promptEvent.userChoice
      return choice.outcome
    } catch {
      return 'unavailable' as const
    }
  }, [promptEvent])

  const value = useMemo(() => ({
    installAvailable: Boolean(promptEvent),
    installed,
    isIos,
    guideOpen,
    setGuideOpen,
    install,
  }), [guideOpen, install, installed, isIos, promptEvent])

  const handleInstall = async () => {
    if (isIos || !promptEvent) {
      setGuideOpen(true)
      return
    }
    await install()
  }

  return (
    <InstallContext.Provider value={value}>
      {children}
      {detectionComplete && !installed && !dismissed && (
        <aside className="fixed bottom-[calc(env(safe-area-inset-bottom)+1rem)] right-4 z-90 flex max-w-[calc(100vw-2rem)] items-center gap-2 rounded-full border border-[#E8E1F0] bg-white p-2 pl-4 shadow-[0_8px_32px_rgba(35,19,63,.18)]">
          <button type="button" onClick={() => void handleInstall()} className="min-h-10 rounded-full border-0 bg-[#5420A8] px-4 text-[13px] font-bold text-white">
            {isIos ? 'Add Koombo to Home Screen' : promptEvent ? 'Install Koombo Seller' : 'Install Koombo Seller'}
          </button>
          <button type="button" aria-label="Dismiss install prompt" onClick={() => setDismissed(true)} className="grid h-9 w-9 place-items-center rounded-full border-0 bg-transparent text-xl text-[#6B6480]">×</button>
        </aside>
      )}
      {guideOpen && !installed && (
        <div className="fixed inset-0 z-100 grid place-items-end bg-black/45 p-3 sm:place-items-center" onClick={() => setGuideOpen(false)}>
          <section role="dialog" aria-modal="true" aria-labelledby="pwa-install-title" onClick={(event) => event.stopPropagation()} className="w-full max-w-md rounded-3xl bg-white p-5 shadow-2xl sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="mb-1 text-xs font-bold uppercase tracking-[.14em] text-[#5420A8]">Install the seller app</p>
                <h2 id="pwa-install-title" className="m-0 text-xl font-extrabold text-[#24133F]">Koombo Seller, one tap away</h2>
              </div>
              <button type="button" aria-label="Close installation instructions" onClick={() => setGuideOpen(false)} className="grid h-9 w-9 shrink-0 place-items-center rounded-full border-0 bg-[#F7F4FB] text-xl text-[#514565]">×</button>
            </div>
            {isIos ? (
              <ol className="mb-0 mt-4 space-y-3 pl-5 text-sm leading-6 text-[#514565]">
                <li>Open this page in <strong>Safari</strong>. If you are in another iPhone browser, choose its option to open the page in Safari.</li>
                <li>Tap <strong>Share</strong> (the square with an arrow pointing up).</li>
                <li>Scroll the share sheet and choose <strong>Add to Home Screen</strong>, then tap <strong>Add</strong>.</li>
                <li>Launch Koombo Seller from the new home-screen icon.</li>
              </ol>
            ) : (
              <ol className="mb-0 mt-4 space-y-3 pl-5 text-sm leading-6 text-[#514565]">
                <li>In Chrome or Edge, open the browser menu or the install icon in the address bar.</li>
                <li>Choose <strong>Install Koombo Seller</strong> or <strong>Install app</strong>, then confirm.</li>
                <li>On Android Chrome, the same option may appear as <strong>Add to Home screen</strong>.</li>
              </ol>
            )}
            <button type="button" onClick={() => setGuideOpen(false)} className="mt-5 min-h-11 w-full rounded-xl border-0 bg-[#5420A8] px-4 text-sm font-bold text-white">Got it</button>
          </section>
        </div>
      )}
    </InstallContext.Provider>
  )
}