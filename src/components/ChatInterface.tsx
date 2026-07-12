'use client'
// src/components/ChatInterface.tsx
import { useState, useRef, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Send, Loader2, Paperclip, FileText } from 'lucide-react'
import toast from 'react-hot-toast'
import Sidebar from './Sidebar'
import SessionTracker from './SessionTracker'
import WalletButton from './WalletButton'
import OnChainSessionLogger, { type LoggedStudySession } from './OnChainSessionLogger'
import type { ChatMessage, Mood } from '@/types'

interface Props { userId: string }

// Lightweight markdown renderer for chat
function renderMessage(text: string) {
  return text
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/`(.*?)`/g, '<code>$1</code>')
    .replace(/^[-•]\s(.+)$/gm, '<li>$1</li>')
    .replace(/(<li>.*<\/li>\n?)+/g, s => `<ul>${s}</ul>`)
    .replace(/\[ \]/g, '<input type="checkbox" disabled />')
    .replace(/\[x\]/gi, '<input type="checkbox" disabled checked />')
    .split('\n\n')
    .map(p => p.startsWith('<ul>') ? p : `<p>${p}</p>`)
    .join('')
}

export default function ChatInterface({ userId }: Props) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [isStreaming, setIsStreaming] = useState(false)
  const [sessionActive, setSessionActive] = useState(false)
  const [sessionStartTime, setSessionStartTime] = useState<Date | null>(null)
  const [refreshSidebar, setRefreshSidebar] = useState(0)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const abortRef = useRef<AbortController | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [isUploading, setIsUploading] = useState(false)
  const [documentCount, setDocumentCount] = useState(0)

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // Send initial greeting on mount
  useEffect(() => {
    if (messages.length === 0) {
      sendMessage("Hi! I'm ready to start.", true)
    }
  }, []) // eslint-disable-line

  useEffect(() => {
    fetch(`/api/documents?userId=${encodeURIComponent(userId)}`)
      .then(res => res.ok ? res.json() : null)
      .then(data => setDocumentCount(data?.documents?.length ?? 0))
      .catch(() => undefined)
  }, [userId])

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    setIsUploading(true)
    const data = new FormData()
    data.append('userId', userId)
    data.append('file', file)
    try {
      const res = await fetch('/api/documents', { method: 'POST', body: data })
      const body = await res.json()
      if (!res.ok) throw new Error(body.error || 'Upload failed')
      setDocumentCount(count => count + 1)
      toast.success(`${file.name} is ready to use`)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Upload failed')
    } finally {
      setIsUploading(false)
      event.target.value = ''
    }
  }

  const sendMessage = useCallback(async (text: string, silent = false) => {
    if (isStreaming) return

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: text,
      createdAt: new Date().toISOString(),
    }

    if (!silent) {
      setMessages(prev => [...prev, userMsg])
    }
    setInput('')
    setIsStreaming(true)

    // Placeholder for streaming response
    const assistantId = (Date.now() + 1).toString()
    setMessages(prev => [
      ...(silent ? prev : [...prev]),
      { id: assistantId, role: 'assistant', content: '', createdAt: new Date().toISOString() },
    ])

    try {
      abortRef.current = new AbortController()
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, message: text }),
        signal: abortRef.current.signal,
      })

      if (!res.ok) throw new Error('Failed to send message')

      const reader = res.body!.getReader()
      const decoder = new TextDecoder()
      let full = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        const chunk = decoder.decode(value)
        const lines = chunk.split('\n')
        for (const line of lines) {
          if (line.startsWith('data: ') && line !== 'data: [DONE]') {
            try {
              const { text } = JSON.parse(line.slice(6))
              full += text
              setMessages(prev =>
                prev.map(m => m.id === assistantId ? { ...m, content: full } : m)
              )
            } catch { /* skip malformed */ }
          }
        }
      }
    } catch (err: unknown) {
      if ((err as Error).name !== 'AbortError') {
        toast.error('Connection issue — please try again.')
        setMessages(prev => prev.filter(m => m.id !== assistantId))
      }
    } finally {
      setIsStreaming(false)
      inputRef.current?.focus()
    }
  }, [userId, isStreaming])

  const handleSend = () => {
    const trimmed = input.trim()
    if (!trimmed || isStreaming) return
    sendMessage(trimmed)
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const handleSessionEnd = async (durationMinutes: number, mood: Mood, tasksCompleted: number, tasksTotal: number) => {
    setSessionActive(false)
    setSessionStartTime(null)
    try {
      // 1. Your existing call to save the session to PostgreSQL
      const dbResponse = await fetch('/api/session/log', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          durationMinutes,
          tasksCompleted,
          tasksTotal
        }),
      });

      if (!dbResponse.ok) throw new Error('Failed to log session in database');

      // 2. Extract the variables directly from the API response
      const responseData = await dbResponse.json();

      // 3. Fire the blockchain event using the extracted responseData
      window.dispatchEvent(
        new CustomEvent('study-agent:session-logged', {
          detail: {
            userId: responseData.userId, // Pulling directly from response
            sessionId: responseData.sessionId, // Pulling directly from response
            contentHash: responseData.contentHash, // Pulling directly from response
            durationMinutes: durationMinutes,
            tasksCompleted: tasksCompleted,
            tasksTotal: tasksTotal,
            streak: responseData.newStreak, // Mapping newStreak to the 'streak' key
          },
        })
      );

    } catch (error) {
      console.error("Error logging session:", error);
    }
    // Tell the agent the session ended
    sendMessage(
      `I've just finished my study session. I studied for approximately ${durationMinutes} minutes. My mood was: ${mood}.`
    )
  }

  return (
    <div className="flex h-[100dvh] overflow-hidden" style={{ background: 'var(--bg)' }}>
      <OnChainSessionLogger />
      {/* Sidebar */}
      <Sidebar userId={userId} refreshKey={refreshSidebar}
        onStartSession={() => { setSessionActive(true); setSessionStartTime(new Date()) }} />

      {/* Main chat area */}
      <main className="flex min-w-0 flex-1 flex-col">
        {/* Header */}
        <header className="flex-shrink-0 border-b"
          style={{ borderColor: 'var(--border)', background: 'var(--surface)' }}>
          <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-5 py-3.5 sm:px-8">
            <div className="min-w-0">
              <h1 className="font-semibold tracking-tight" style={{ color: 'var(--text)' }}>Study Agent</h1>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {isStreaming ? 'Working through it…' : 'Your focused study space'}
              </p>
            </div>
            <div className="flex items-center gap-2 sm:gap-3">
              {documentCount > 0 && <span className="hidden text-xs sm:inline" style={{ color: 'var(--text-muted)' }}>{documentCount} note{documentCount === 1 ? '' : 's'} loaded</span>}
              <input ref={fileInputRef} type="file" accept=".pdf,.docx,.pptx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.presentationml.presentation" className="hidden" onChange={handleFileUpload} />
              <button onClick={() => fileInputRef.current?.click()} disabled={isUploading} className="flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-xs transition-opacity disabled:opacity-60 sm:px-3" style={{ border: '1px solid var(--border)', color: 'var(--text)' }} title="Upload study notes">
                {isUploading ? <Loader2 size={14} className="animate-spin" /> : <Paperclip size={14} />}
                <span className="hidden sm:inline">{isUploading ? 'Indexing...' : 'Add notes'}</span>
              </button>
              <WalletButton />
              {sessionActive && sessionStartTime && <SessionTracker startTime={sessionStartTime} onEnd={handleSessionEnd} />}
            </div>
          </div>
        </header>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-3xl space-y-7 px-5 py-8 sm:px-8 sm:py-10">
            <AnimatePresence initial={false}>
              {messages.map(msg => (
                <motion.div key={msg.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25 }}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>

                  {msg.role === 'assistant' && (
                    <div className="flex max-w-full gap-3 sm:max-w-[44rem]">
                      {/* Agent avatar */}
                      <div className="flex-shrink-0 mt-1 flex h-8 w-8 items-center justify-center rounded-lg text-lg"
                        style={{ background: 'var(--primary-dim)', border: '1px solid var(--primary)' }}>
                        🐕
                      </div>
                      <div className="rounded-2xl rounded-tl-sm px-4 py-3 prose-chat"
                        style={{ background: 'var(--surface)', border: '1px solid var(--border)', color: 'var(--text)', fontSize: '14px', lineHeight: '1.7' }}>
                        {msg.content ? (
                          <div dangerouslySetInnerHTML={{ __html: renderMessage(msg.content) }} />
                        ) : (
                          <div className="flex gap-1 py-1">
                            {[0, 1, 2].map(i => (
                              <span key={i} className="h-1.5 w-1.5 rounded-full animate-pulse-dot"
                                style={{ background: 'var(--primary)', animationDelay: `${i * 0.2}s` }} />
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {msg.role === 'user' && (
                    <div className="max-w-full rounded-2xl rounded-tr-sm px-4 py-3 sm:max-w-[36rem]"
                      style={{ background: 'var(--primary-dim)', border: '1px solid var(--primary)', color: 'var(--text)', fontSize: '14px', lineHeight: '1.6' }}>
                      {msg.content}
                    </div>
                  )}
                </motion.div>
              ))}
            </AnimatePresence>
            <div ref={messagesEndRef} />
          </div>
        </div>

        {/* Input area */}
        <footer className="flex-shrink-0 border-t px-5 pb-5 pt-3 sm:px-8 sm:pb-7" style={{ borderColor: 'var(--border)', background: 'var(--surface)' }}>
          <div className="mx-auto w-full max-w-3xl">
            <div className="flex items-end gap-3 rounded-2xl p-2.5 shadow-lg"
              style={{ background: 'var(--surface-2)', border: '1px solid var(--border)' }}>
              <textarea
                ref={inputRef}
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Type a message… (Enter to send, Shift+Enter for new line)"
                rows={1}
                className="flex-1 resize-none bg-transparent text-sm outline-none"
                style={{
                  color: 'var(--text)',
                  maxHeight: '120px',
                  fontFamily: 'var(--font-sans)',
                  lineHeight: '1.6',
                }}
              />
              <button
                onClick={handleSend}
                disabled={!input.trim() || isStreaming}
                className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg transition-all"
                style={{
                  background: input.trim() && !isStreaming ? 'var(--primary)' : 'var(--surface-3)',
                  color: input.trim() && !isStreaming ? 'white' : 'var(--text-faint)',
                }}>
                {isStreaming
                  ? <Loader2 size={15} className="animate-spin" />
                  : <Send size={15} />}
              </button>
            </div>
            <p className="mt-2.5 text-center text-xs" style={{ color: 'var(--text-faint)' }}>
              <FileText size={12} className="inline mr-1" /> Upload PDF, DOCX, or PPTX notes for grounded quizzes and study help.
            </p>
          </div>
        </footer>
      </main>
    </div>
  )
}
