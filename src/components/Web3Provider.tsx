'use client'

import { ReactNode, useState } from 'react'
import { WagmiProvider } from 'wagmi'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createAppKit } from '@reown/appkit/react'
import { WagmiAdapter } from '@reown/appkit-adapter-wagmi'
import { baseSepolia } from '@reown/appkit/networks'

const projectId = process.env.NEXT_PUBLIC_WALLET_CONNECT_ID || '00000000000000000000000000000000'
const wagmiAdapter = new WagmiAdapter({ networks: [baseSepolia], projectId, ssr: true })

createAppKit({
  adapters: [wagmiAdapter],
  networks: [baseSepolia],
  projectId,
  metadata: {
    name: 'Study Agent',
    description: 'Verifiable study sessions on Base',
    url: typeof window === 'undefined' ? 'http://localhost:3000' : window.location.origin,
    icons: [],
  },
  features: { analytics: false, email: false, socials: [] },
})

export default function Web3Provider({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => new QueryClient())
  return <WagmiProvider config={wagmiAdapter.wagmiConfig}><QueryClientProvider client={queryClient}>{children}</QueryClientProvider></WagmiProvider>
}
