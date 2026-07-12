// src/app/layout.tsx
import OnChainSessionLogger from '@/components/OnChainSessionLogger'
import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import { Toaster } from 'react-hot-toast'
import Web3Provider from '@/components/Web3Provider'
import './globals.css'

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'StudyLy',
  description: 'A calm, adaptive study supervisor that builds consistent habits, not pressure.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body>
        <Web3Provider>
          <OnChainSessionLogger />
          {children}
        </Web3Provider>
        <Toaster
          position="bottom-right"
          toastOptions={{
            style: {
              background: '#1E2438',
              color: '#E8E6FF',
              border: '1px solid #2A2F47',
              borderRadius: '12px',
              fontFamily: 'var(--font-inter)',
              fontSize: '14px',
            },
            success: { iconTheme: { primary: '#34D399', secondary: '#1E2438' } },
            error: { iconTheme: { primary: '#F87171', secondary: '#1E2438' } },
          }}
        />
      </body>
    </html>
  )
}
