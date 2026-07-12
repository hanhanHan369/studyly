'use client'

import { Wallet } from 'lucide-react'
import { useAppKit, useAppKitAccount } from '@reown/appkit/react'

export default function WalletButton() {
  const { open } = useAppKit()
  const { address, isConnected } = useAppKitAccount()
  const missingProjectId = !process.env.NEXT_PUBLIC_WALLET_CONNECT_ID
  const label = isConnected && address ? `${address.slice(0, 6)}…${address.slice(-4)}` : 'Connect wallet'

  return <button onClick={() => open()} disabled={missingProjectId}
    title={missingProjectId ? 'Add NEXT_PUBLIC_WALLET_CONNECT_ID to .env first' : 'Connect Base Sepolia wallet'}
    className="flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs transition-opacity disabled:opacity-50 sm:px-3"
    style={{ border: '1px solid var(--border)', color: isConnected ? 'var(--primary-light)' : 'var(--text)' }}>
    <Wallet size={14} /><span className="hidden sm:inline">{label}</span>
  </button>
}
