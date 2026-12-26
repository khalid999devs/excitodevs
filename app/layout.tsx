import type { Metadata, Viewport } from 'next'
import localFont from 'next/font/local'
import './globals.css'

const figtree = localFont({
  src: './fonts/figtree.woff2',
  weight: '300 900',
  display: 'swap',
  variable: '--font-figtree',
})

const title = 'ExcitoDevs · We turn ideas into real software'
const description = 'ExcitoDevs is a software studio. We design and build apps, web platforms and AI tools for people and businesses. See FocusBond, Piccove, ScamOffer and TieProof.'

export const metadata: Metadata = {
  metadataBase: new URL('https://excitodevs.pages.dev'),
  title,
  description,
  openGraph: { type: 'website', url: '/', title, description, siteName: 'ExcitoDevs', images: [{ url: '/og.png', width: 1200, height: 630, alt: 'The ExcitoDevs dot looking up at the moon' }] },
  twitter: { card: 'summary_large_image', title, description, images: ['/og.png'] },
  icons: { icon: [{ url: '/favicon.svg', type: 'image/svg+xml' }, { url: '/favicon-32.png', sizes: '32x32', type: 'image/png' }], apple: '/apple-touch-icon.png' },
}

export const viewport: Viewport = {
  themeColor: '#0e0f17',
  colorScheme: 'dark',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
}

const boot = `document.documentElement.classList.add('js');if(matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.classList.add('calm')`

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={figtree.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: boot }} />
      </head>
      <body>{children}</body>
    </html>
  )
}
