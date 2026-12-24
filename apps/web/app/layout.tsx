import type { Metadata } from 'next'
import { geistSans, michroma, microgrammaFont } from '@/lib/fonts'
import './globals.css'
import { Providers } from '@/components/Providers'
import Script from 'next/script'

export const metadata: Metadata = {
  title: {
    default: 'OBPARK INC Admin',
    template: '%s | OBPARK INC Admin',
  },
  description: 'OBPARK INC Admin Portal — The Future of Spatial Computing',
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
      noimageindex: true,
    },
  },
  icons: {
    icon: '/icon.png',
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${michroma.variable} ${microgrammaFont.variable}`}
      suppressHydrationWarning
    >
      <body className={`${geistSans.className} font-sans antialiased text-[#263431] bg-[#D0DDD4]`}>
        <Script
          src="https://checkout.razorpay.com/v1/checkout.js"
          strategy="afterInteractive"
        />

        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  )
}
