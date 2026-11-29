import localFont from 'next/font/local'
import { Michroma, Plus_Jakarta_Sans } from 'next/font/google'

export const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-plus-jakarta',
  display: 'swap',
})

export const michroma = Michroma({
  weight: '400',
  subsets: ['latin'],
  variable: '--font-michroma',
  display: 'swap',
  preload: true,
})

export const microgrammaFont = localFont({
  src: '../public/fonts/microgramma-bold.otf',
  variable: '--font-microgramma',
  display: 'swap',
  weight: '700',
})

// Deterministic typography configuration that prevents SSR/client font className hydration mismatches
export const microgrammaBold = {
  className: 'font-microgramma-bold',
  variable: microgrammaFont.variable,
  style: {
    fontFamily: "'Microgramma Bold', var(--font-microgramma), 'Michroma', sans-serif",
  },
}

export const geistSans = localFont({
  src: '../public/fonts/geist-variable.woff2',
  variable: '--font-geist-sans',
  display: 'swap',
})

export const FONTS = {
  plusJakarta,
  microgrammaBold,
  michroma,
  geistSans,
}

export default FONTS


