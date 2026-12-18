import type { Metadata, Viewport } from 'next'
import { Public_Sans } from 'next/font/google'
import { SwRegister } from '@/components/sw-register'
import './globals.css'

const font = Public_Sans({ subsets: ['latin'], variable: '--font-public-sans', display: 'swap' })

export const metadata: Metadata = {
  title: { default: 'wacrm', template: '%s · wacrm' },
  description: 'Tu CRM de WhatsApp, simple y con agente.',
  manifest: '/manifest.webmanifest',
  appleWebApp: { capable: true, title: 'wacrm', statusBarStyle: 'black-translucent' },
  icons: { icon: '/icons/icon-192.png', apple: '/icons/icon-192.png' },
}

export const viewport: Viewport = {
  themeColor: '#262626',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={font.variable} style={{ fontFamily: 'var(--font-public-sans), system-ui, sans-serif' }}>
      <body>
        {children}
        <SwRegister />
      </body>
    </html>
  )
}
