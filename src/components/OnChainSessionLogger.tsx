'use client'

import { useEffect } from 'react'
import { useAccount, usePublicClient, useWriteContract } from 'wagmi'
import { baseSepolia } from 'wagmi/chains'
import toast from 'react-hot-toast'
import { baseSepoliaContractAddress, studyLogAbi } from '@/lib/study-log-contract'

export interface LoggedStudySession {
  userId: string; sessionId: string; contentHash: `0x${string}`; durationMinutes: number
  tasksCompleted: number; tasksTotal: number; streak: number
}

export default function OnChainSessionLogger() {
  const { address, isConnected, chainId } = useAccount()
  const client = usePublicClient({ chainId: baseSepolia.id })
  const { writeContractAsync } = useWriteContract()

  useEffect(() => {
    const log = async (event: Event) => {
      const session = (event as CustomEvent<LoggedStudySession>).detail
      if (!baseSepoliaContractAddress) return toast('Session saved locally. Deploy StudyLog to enable on-chain verification.', { icon: '⏳' })
      if (!isConnected || !address) return toast('Session saved locally. Connect your wallet to verify future sessions.', { icon: '🔗' })
      if (chainId !== baseSepolia.id) return toast.error('Switch your wallet to Base Sepolia to verify this session.')
      try {
        toast.loading('Requesting wallet confirmation…', { id: `chain-${session.sessionId}` })
        const txHash = await writeContractAsync({ address: baseSepoliaContractAddress, abi: studyLogAbi, functionName: 'logSession', args: [session.contentHash, session.durationMinutes, session.tasksCompleted, session.tasksTotal, session.streak], chainId: baseSepolia.id })
        toast.loading('Confirming transaction on Base Sepolia…', { id: `chain-${session.sessionId}` })
        await client?.waitForTransactionReceipt({ hash: txHash })
        const response = await fetch('/api/session/onchain', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ userId: session.userId, sessionId: session.sessionId, contentHash: session.contentHash, txHash, walletAddress: address }) })
        if (!response.ok) throw new Error('The transaction succeeded, but local verification status could not be saved.')
        toast.success('Study session verified on Base Sepolia.', { id: `chain-${session.sessionId}` })
      } catch (error) {
        console.error('On-chain session log failed:', error)
        toast.error(error instanceof Error ? error.message : 'On-chain verification was not completed.', { id: `chain-${session.sessionId}` })
      }
    }
    window.addEventListener('study-agent:session-logged', log)
    return () => window.removeEventListener('study-agent:session-logged', log)
  }, [address, chainId, client, isConnected, writeContractAsync])

  return null
}
