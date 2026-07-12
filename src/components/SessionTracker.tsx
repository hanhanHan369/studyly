'use client'
// src/components/SessionTracker.tsx
import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Square, CheckSquare } from 'lucide-react'
import toast from 'react-hot-toast'
import type { Mood } from '@/types'

interface Props {
  startTime: Date
  onEnd: (durationMinutes: number, mood: Mood, tasksCompleted: number, tasksTotal: number) => void
}

function formatElapsed(seconds: number) {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m}:${String(s).padStart(2, '0')}`
}

export default function SessionTracker({ startTime, onEnd }: Props) {
  const [elapsed, setElapsed] = useState(0)
  const [showEndModal, setShowEndModal] = useState(false)
  const [mood, setMood] = useState<Mood>('neutral')
  const [tasksCompleted, setTasksCompleted] = useState(0)
  const [tasksTotal, setTasksTotal] = useState(3)

  useEffect(() => {
    const id = setInterval(() => {
      setElapsed(Math.floor((Date.now() - startTime.getTime()) / 1000))
    }, 1000)
    return () => clearInterval(id)
  }, [startTime])

  const handleEnd = async () => {
    const minutes = Math.max(1, Math.round(elapsed / 60))
    setShowEndModal(false)
    toast.success(`Session logged — ${minutes} minutes!`)
    onEnd(minutes, mood, tasksCompleted, tasksTotal)
  }

  const MOODS: { value: Mood; label: string; emoji: string }[] = [
    { value: 'motivated', label: 'Motivated', emoji: '⚡' },
    { value: 'neutral', label: 'Neutral', emoji: '😐' },
    { value: 'tired', label: 'Tired', emoji: '😴' },
  ]

  return (
    <>
      {/* Compact timer pill in header */}
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-2 rounded-xl px-3 py-1.5 animate-breathe"
          style={{ background: 'var(--surface-2)', border: '1px solid var(--primary)', fontSize: '13px' }}>
          <span className="h-2 w-2 rounded-full animate-pulse-dot" style={{ background: 'var(--success)' }} />
          <span className="font-mono font-semibold" style={{ color: 'var(--text)' }}>
            {formatElapsed(elapsed)}
          </span>
          <span className="text-xs" style={{ color: 'var(--text-muted)' }}>active</span>
        </div>
        <button
          onClick={() => setShowEndModal(true)}
          className="flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-medium transition-colors"
          style={{ background: 'var(--surface-3)', color: 'var(--text-muted)', border: '1px solid var(--border)' }}>
          <Square size={13} />
          End
        </button>
      </div>

      {/* End session modal */}
      <AnimatePresence>
        {showEndModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)' }}
            onClick={e => { if (e.target === e.currentTarget) setShowEndModal(false) }}>

            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.2 }}
              className="w-full max-w-sm rounded-2xl p-6"
              style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>

              <h2 className="text-lg font-semibold mb-1" style={{ color: 'var(--text)' }}>
                Session complete 🎉
              </h2>
              <p className="text-sm mb-6" style={{ color: 'var(--text-muted)' }}>
                You studied for <strong style={{ color: 'var(--primary-light)' }}>
                  {Math.max(1, Math.round(elapsed / 60))} minutes
                </strong>. Let's log this.
              </p>

              {/* Mood selection */}
              <div className="mb-5">
                <p className="text-xs font-medium mb-2" style={{ color: 'var(--text-muted)' }}>
                  How were you feeling?
                </p>
                <div className="flex gap-2">
                  {MOODS.map(m => (
                    <button key={m.value}
                      onClick={() => setMood(m.value)}
                      className="flex-1 rounded-xl py-2.5 text-sm font-medium transition-all"
                      style={{
                        background: mood === m.value ? 'var(--primary-dim)' : 'var(--surface-3)',
                        border: `1px solid ${mood === m.value ? 'var(--primary)' : 'var(--border)'}`,
                        color: mood === m.value ? 'var(--primary-light)' : 'var(--text-muted)',
                      }}>
                      {m.emoji} {m.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Tasks completed */}
              <div className="mb-6">
                <p className="text-xs font-medium mb-2" style={{ color: 'var(--text-muted)' }}>
                  Tasks completed
                </p>
                <div className="flex items-center gap-3">
                  <input type="range" min={0} max={tasksTotal} value={tasksCompleted}
                    onChange={e => setTasksCompleted(Number(e.target.value))}
                    className="flex-1 accent-violet-500" />
                  <span className="text-sm font-semibold w-12 text-center"
                    style={{ color: 'var(--primary-light)' }}>
                    {tasksCompleted}/{tasksTotal}
                  </span>
                </div>
                <div className="flex justify-between mt-1">
                  <button onClick={() => setTasksTotal(t => Math.max(1, t - 1))}
                    className="text-xs" style={{ color: 'var(--text-faint)' }}>− fewer tasks</button>
                  <button onClick={() => setTasksTotal(t => t + 1)}
                    className="text-xs" style={{ color: 'var(--text-faint)' }}>+ more tasks</button>
                </div>
              </div>

              <div className="flex gap-3">
                <button onClick={() => setShowEndModal(false)}
                  className="flex-1 rounded-xl py-2.5 text-sm"
                  style={{ background: 'var(--surface-3)', color: 'var(--text-muted)', border: '1px solid var(--border)' }}>
                  Keep going
                </button>
                <button onClick={handleEnd}
                  className="flex-1 flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-medium"
                  style={{ background: 'var(--primary)', color: 'white' }}>
                  <CheckSquare size={15} />
                  Log session
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
