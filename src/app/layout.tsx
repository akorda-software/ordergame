import type { Metadata, Viewport } from 'next'
import { Inter, Space_Grotesk } from 'next/font/google'
import './globals.css'
import { ThemeProvider } from '@/context/ThemeContext'
import { AuthProvider } from '@/context/AuthContext'
import { UIProvider } from '@/context/UIContext'
import { NavBar } from '@/components/NavBar'
import { Background } from '@/components/Background'

const body = Inter({ subsets: ['latin'], variable: '--font-body', display: 'swap' })
const display = Space_Grotesk({ subsets: ['latin'], variable: '--font-display', display: 'swap' })

export const metadata: Metadata = {
  title: 'Order Game · Ordena las gemas',
  description:
    'Un juego de deducción inspirado en Wordle: ordena las gemas y descubre la combinación secreta en solo 7 intentos. Solo sabrás cuántas están bien colocadas, pero no cuáles.',
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#08071a',
}

// Runs before first paint so a saved light theme never flashes dark.
const themeInit = `try{var t=localStorage.getItem('theme');var light=t?t==='light':window.matchMedia('(prefers-color-scheme: light)').matches;if(light){document.documentElement.classList.remove('dark')}}catch(e){}`

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`dark ${body.variable} ${display.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInit }} />
      </head>
      <body>
        <ThemeProvider>
          <AuthProvider>
            <UIProvider>
              <Background />
              <NavBar />
              {children}
            </UIProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
