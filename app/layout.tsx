import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Inter, Lora } from 'next/font/google'
import { siteUrl } from '@/lib/site-url'
import './globals.css'

const lora = Lora({ subsets: ['latin'], variable: '--font-lora', display: 'swap' })
const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' })

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: 'UNCON | USA-Nepal Community Outreach Network', template: '%s | UNCON' },
  description: 'UNCON works with communities to help alleviate hunger and poverty and support health care activities for underprivileged people in Nepal and other parts of the world.',
  applicationName: 'UNCON',
  keywords: ['UNCON', 'USA-Nepal Community Outreach Network', 'Nepal NGO', 'nonprofit', 'community development', 'education Nepal', 'health care Nepal', 'volunteer', 'donate'],
  alternates: { canonical: '/' },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1, 'max-video-preview': -1 } },
  icons: { icon: '/icon.svg', apple: '/apple-icon.png' },
  openGraph: { siteName: 'UNCON', type: 'website', locale: 'en_US', url: '/', title: 'UNCON | USA-Nepal Community Outreach Network', description: 'Community-led work to fight hunger and poverty and support health care and education in Nepal.', images: [{ url: '/uncon-hero.webp', width: 1200, height: 630, alt: 'UNCON community outreach in Nepal' }] },
  twitter: { card: 'summary_large_image', title: 'UNCON | USA-Nepal Community Outreach Network', description: 'Community-led work to fight hunger and poverty and support health care and education in Nepal.', images: ['/uncon-hero.webp'] },
}

export const viewport: Viewport = { colorScheme: 'light', themeColor: '#1E293B', width: 'device-width', initialScale: 1, viewportFit: 'cover' }

const orgJsonLd = [
  { '@context': 'https://schema.org', '@type': 'NGO', '@id': `${siteUrl()}/#organization`, name: 'UNCON', alternateName: 'USA-Nepal Community Outreach Network', url: siteUrl(), logo: `${siteUrl()}/apple-icon.png`, description: 'UNCON works with communities to help alleviate hunger and poverty and support health care activities for underprivileged people in Nepal and other parts of the world.', areaServed: ['Nepal', 'United States'] },
  { '@context': 'https://schema.org', '@type': 'WebSite', '@id': `${siteUrl()}/#website`, name: 'UNCON', url: siteUrl(), inLanguage: 'en', publisher: { '@id': `${siteUrl()}/#organization` } },
]

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" className={`${lora.variable} ${inter.variable}`}><body><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd).replace(/</g, '\\u003c') }} /><a href="#main" className="skip-link">Skip to content</a>{children}{process.env.NODE_ENV === 'production' && <Analytics />}</body></html>
}
