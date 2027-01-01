import type { Metadata, Viewport } from 'next'
import { Plus_Jakarta_Sans } from 'next/font/google'
import ServiceWorkerRegistration from './components/ServiceWorkerRegistration'
import FirebaseAnalytics from './components/FirebaseAnalytics'
import { CookieConsentProvider } from './components/cookies/CookieConsentProvider'
import './globals.css'

const jakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  display: 'swap',
  variable: '--font-jakarta',
})

export const metadata: Metadata = {
  title: { default: 'Koombo Seller', template: '%s | Koombo Seller' },
  applicationName: 'Koombo Seller',
  description: 'Manage your Koombo shop, products, and customer conversations.',
  robots: { index: false, follow: false },
  manifest: '/manifest.webmanifest',
  icons: {
    icon: [
      { url: '/favicon-v2.ico?v=20261122', type: 'image/x-icon' },
      { url: '/pwa-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/pwa-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
  appleWebApp: {
    capable: true,
    title: 'Koombo',
    statusBarStyle: 'default',
    startupImage: [{ url: '/apple-touch-icon.png' }],
  },
}

export const viewport: Viewport = {
  themeColor: '#5420A8',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={jakartaSans.variable}>
      <body className="antialiased">
        <CookieConsentProvider>
          <FirebaseAnalytics />
          <ServiceWorkerRegistration />
          {children}
        </CookieConsentProvider>
      </body>
    </html>
  )
}
