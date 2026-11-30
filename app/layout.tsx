import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { siteUrl } from '@/lib/site-url'
import './globals.css'

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: 'UNCON | USA-Nepal Community Outreach Network', template: '%s | UNCON' },
  description: 'UNCON works with communities to help alleviate hunger and poverty and support health care activities for underprivileged people in Nepal and other parts of the world.',
  applicationName: 'UNCON',
  icons: { icon: '/icon.svg', apple: '/apple-icon.png' },
  openGraph: { siteName: 'UNCON', type: 'website' },
}

export const viewport: Viewport = { colorScheme: 'light', themeColor: '#0b3b8c', width: 'device-width', initialScale: 1 }

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}{process.env.NODE_ENV === 'production' && <Analytics />}</body></html>
}
