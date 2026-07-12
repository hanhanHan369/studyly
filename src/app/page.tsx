'use client'
// src/app/page.tsx
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import ChatPage from '@/components/ChatInterface'

export default function Home() {
  const router = useRouter()
  const [userId, setUserId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const stored = localStorage.getItem('studyAgentUserId')
    if (!stored) {
      router.push('/onboarding')
    } else {
      setUserId(stored)
      setLoading(false)
    }
  }, [router])

  if (loading || !userId) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="flex gap-1.5">
          {[0, 1, 2].map(i => (
            <span
              key={i}
              className="h-2 w-2 rounded-full animate-pulse-dot"
              style={{
                background: 'var(--primary)',
                animationDelay: `${i * 0.2}s`,
              }}
            />
          ))}
        </div>
      </div>
    )
  }

  return <ChatPage userId={userId} />
}
