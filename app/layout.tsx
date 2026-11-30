import type { Metadata, Viewport } from 'next'
import { Barlow_Condensed, Saira_Condensed, Share_Tech_Mono } from 'next/font/google'
import React from 'react'

import './globals.css'
import { SITE_URL, safeJsonLd } from '@/lib/site-config'

const sairaCondensed = Saira_Condensed({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600'],
  variable: '--font-saira-condensed',
  display: 'swap',
})

const barlowCondensed = Barlow_Condensed({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600'],
  variable: '--font-barlow-condensed',
  display: 'swap',
})

const shareTechMono = Share_Tech_Mono({
  subsets: ['latin'],
  weight: '400',
  variable: '--font-share-tech-mono',
  display: 'swap',
})

const TITLE = 'Möbius Strip · Interactive 3D WebGL Hologram'
const DESCRIPTION =
  'Interactive 3D Möbius strip WebGL experiment in Next.js and Three.js featuring parametric Darboux geometry, a 3D scissor centerline cut tool, GLSL spark VFX, and a static blueprint hologram mat.'

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: 'Möbius Strip',
  title: {
    default: TITLE,
    template: '%s | Möbius Strip',
  },
  description: DESCRIPTION,
  keywords: [
    'Möbius strip',
    'Mobius topology',
    '3D WebGL',
    'Three.js',
    'GLSL shaders',
    'non-orientable surface',
    'interactive topology',
    'Next.js 3D',
  ],
  authors: [{ name: 'Vigneshwaran K', url: 'https://github.com/vigneshwaran-codes' }],
  creator: 'Vigneshwaran K',
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: '/',
    siteName: 'Möbius Strip',
    title: TITLE,
    description: DESCRIPTION,
  },
  twitter: {
    card: 'summary_large_image',
    title: TITLE,
    description: DESCRIPTION,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
}

export const viewport: Viewport = {
  themeColor: '#000000',
  colorScheme: 'dark',
  width: 'device-width',
  initialScale: 1,
}

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: TITLE,
  description: DESCRIPTION,
  url: SITE_URL,
  author: {
    '@type': 'Person',
    name: 'Vigneshwaran K',
    url: 'https://github.com/vigneshwaran-codes',
  },
  applicationCategory: 'MultimediaApplication',
  operatingSystem: 'Any',
  browserRequirements: 'Requires WebGL2',
  featureList: [
    'Parametric WebGL glass Möbius strip with exact Darboux normal geometry',
    'Magnetic hover cell flexing and click soliton wave shaders',
    'Interactive 3D scissor cut-seam tool with spark particles and slow loop unfold',
    'Static frosted 2048x2048 blueprint hologram mat with upward projection rays',
  ],
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${sairaCondensed.variable} ${barlowCondensed.variable} ${shareTechMono.variable} dark`}
    >
      <body className="bg-void text-ice antialiased">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }}
        />
        {children}
      </body>
    </html>
  )
}
