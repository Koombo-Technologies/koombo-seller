import type { Metadata, Viewport } from 'next'
import { Plus_Jakarta_Sans } from 'next/font/google'
import './globals.css'

const jakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  display: 'swap',
  variable: '--font-jakarta',
})

export const metadata: Metadata = {
  title: 'Seller setup | Koombo',
  description: 'Create your Koombo seller account and set up your shop.',
  robots: { index: false, follow: false },
  icons: {
    icon: '/favicon-v2.ico?v=20261122',
    apple: '/apple-icon.png?v=20261122',
  },
}

export const viewport: Viewport = {
  themeColor: '#806091',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={jakartaSans.variable}>
      <body className="antialiased">{children}</body>
    </html>
  )
}
