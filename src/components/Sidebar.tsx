'use client'
// src/components/Sidebar.tsx
import { useEffect, useState } from 'react'
import { Flame, Trophy, BookOpen, LogOut, Link2 } from 'lucide-react'
import { format, differenceInDays } from 'date-fns'
import type { UserProfile, StudySession } from '@/types'

interface Props {
  userId: string
  refreshKey: number
  onStartSession: () => void
}

export default function Sidebar({ userId, refreshKey, onStartSession }: Props) {
  const [user, setUser] = useState<UserProfile | null>(null)
  const [sessions, setSessions] = useState<StudySession[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch(`/api/user?userId=${userId}`)
      .then(r => r.json())
      .then(({ user }) => {
        setUser(user)
        setSessions(user?.sessions ?? [])
      })
      .finally(() => setLoading(false))
  }, [userId, refreshKey])

  const weekSessions = sessions.filter(s =>
    differenceInDays(new Date(), new Date(s.createdAt)) <= 7
  )
  const avgMinutes = weekSessions.length
    ? Math.round(weekSessions.reduce((a, b) => a + b.durationMinutes, 0) / weekSessions.length)
    : 0

  const handleLogout = () => {
    if (confirm('Reset and start over? This will clear your local session.')) {
      localStorage.removeItem('studyAgentUserId')
      window.location.href = '/onboarding'
    }
  }

  const copyHudCode = async () => {
    try {
      await navigator.clipboard.writeText(userId)
      alert('HUD connection code copied. Paste it into the extension settings.')
    } catch {
      window.prompt('Copy this HUD connection code:', userId)
    }
  }

  if (loading) {
    return (
      <aside className="hidden w-72 flex-shrink-0 border-r md:flex items-center justify-center"
        style={{ borderColor: 'var(--border)', background: 'var(--surface)' }}>
        <div className="flex gap-1">
          {[0, 1, 2].map(i => (
            <span key={i} className="h-1.5 w-1.5 rounded-full animate-pulse-dot"
              style={{ background: 'var(--primary)', animationDelay: `${i * 0.2}s` }} />
          ))}
        </div>
      </aside>
    )
  }

  return (
    <aside className="hidden w-72 flex-shrink-0 flex-col border-r md:flex"
      style={{ borderColor: 'var(--border)', background: 'var(--surface)' }}>

      {/* Profile */}
      <div className="p-6 pb-5 border-b" style={{ borderColor: 'var(--border)' }}>
        <p className="mb-5 text-[11px] font-semibold uppercase tracking-[0.18em]" style={{ color: 'var(--primary-light)' }}>Study space</p>
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl flex items-center justify-center text-lg font-semibold"
            style={{ background: 'var(--primary-dim)', color: 'var(--primary-light)' }}>
            {user?.name?.charAt(0).toUpperCase() ?? '?'}
          </div>
          <div>
            <p className="font-medium text-sm" style={{ color: 'var(--text)' }}>{user?.name}</p>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              {user?.subjects?.slice(0, 2).join(', ')}
              {(user?.subjects?.length ?? 0) > 2 && ` +${(user?.subjects?.length ?? 0) - 2}`}
            </p>
          </div>
        </div>
      </div>

      {/* Streak */}
      <div className="p-6 border-b" style={{ borderColor: 'var(--border)' }}>
        <p className="text-xs font-medium uppercase tracking-wider mb-3" style={{ color: 'var(--text-faint)' }}>
          Progress
        </p>
        <div className="flex gap-3">
          <div className="flex-1 rounded-xl p-3 text-center"
            style={{ background: 'var(--surface-3)', border: '1px solid var(--border)' }}>
            <div className={`text-2xl font-bold ${(user?.currentStreak ?? 0) > 0 ? 'animate-streak-glow' : ''}`}
              style={{ color: 'var(--warning)' }}>
              {user?.currentStreak ?? 0}
            </div>
            <div className="flex items-center justify-center gap-1 mt-0.5">
              <Flame size={11} style={{ color: 'var(--warning)' }} />
              <span className="text-xs" style={{ color: 'var(--text-muted)' }}>streak</span>
            </div>
          </div>
          <div className="flex-1 rounded-xl p-3 text-center"
            style={{ background: 'var(--surface-3)', border: '1px solid var(--border)' }}>
            <div className="text-2xl font-bold" style={{ color: 'var(--success)' }}>
              {user?.longestStreak ?? 0}
            </div>
            <div className="flex items-center justify-center gap-1 mt-0.5">
              <Trophy size={11} style={{ color: 'var(--success)' }} />
              <span className="text-xs" style={{ color: 'var(--text-muted)' }}>best</span>
            </div>
          </div>
        </div>
      </div>

      {/* Weekly stats */}
      <div className="p-6 border-b" style={{ borderColor: 'var(--border)' }}>
        <p className="text-xs font-medium uppercase tracking-wider mb-3" style={{ color: 'var(--text-faint)' }}>
          This week
        </p>
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span style={{ color: 'var(--text-muted)' }}>Sessions</span>
            <span style={{ color: 'var(--text)' }}>{weekSessions.length}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span style={{ color: 'var(--text-muted)' }}>Avg. per session</span>
            <span style={{ color: 'var(--text)' }}>{avgMinutes > 0 ? `${avgMinutes} min` : '—'}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span style={{ color: 'var(--text-muted)' }}>Target</span>
            <span style={{ color: 'var(--primary-light)' }}>{user?.baselineMinutes ?? 10} min</span>
          </div>
        </div>
      </div>

      {/* Recent sessions */}
      {sessions.length > 0 && (
        <div className="p-6 border-b flex-1 overflow-y-auto" style={{ borderColor: 'var(--border)' }}>
          <p className="text-xs font-medium uppercase tracking-wider mb-3" style={{ color: 'var(--text-faint)' }}>
            Recent sessions
          </p>
          <div className="space-y-2">
            {sessions.slice(0, 5).map(s => (
              <div key={s.id} className="flex items-center justify-between text-xs rounded-lg px-2.5 py-2"
                style={{ background: 'var(--surface-3)' }}>
                <div>
                  <span style={{ color: 'var(--text)' }}>{s.durationMinutes} min</span>
                  <span className="ml-1.5" style={{ color: s.mood === 'motivated' ? 'var(--success)' : s.mood === 'tired' ? 'var(--text-faint)' : 'var(--text-muted)' }}>
                    {s.mood === 'motivated' ? '⚡' : s.mood === 'tired' ? '😴' : '😐'}
                  </span>
                </div>
                <span style={{ color: 'var(--text-faint)' }}>
                  {format(new Date(s.createdAt), 'dd MMM')}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Start session button */}
      <div className="p-6 space-y-2 mt-auto">
        <button
          onClick={onStartSession}
          className="w-full flex items-center justify-center gap-2 rounded-xl py-3 font-medium text-sm transition-all"
          style={{ background: 'var(--primary)', color: 'white' }}>
          <BookOpen size={16} />
          Start Study Session
        </button>
        <button onClick={copyHudCode}
          className="w-full flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs transition-opacity hover:opacity-75"
          style={{ background: 'var(--surface-3)', color: 'var(--primary-light)', border: '1px solid var(--border)' }}>
          <Link2 size={12} />
          Copy HUD connection code
        </button>
        <button onClick={handleLogout}
          className="w-full flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs transition-opacity hover:opacity-70"
          style={{ color: 'var(--text-faint)' }}>
          <LogOut size={12} />
          Reset account
        </button>
      </div>
    </aside>
  )
}
