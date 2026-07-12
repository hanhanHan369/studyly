'use client'
// src/components/OnboardingFlow.tsx
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronRight, Plus, X, BookOpen } from 'lucide-react'
import toast from 'react-hot-toast'
import type { OnboardingData, ExamDate } from '@/types'

const STEPS = [
  { id: 1, title: "Let's get to know you", subtitle: "Quick setup — takes about 2 minutes" },
  { id: 2, title: 'What are you studying?', subtitle: 'Add your subjects and upcoming exams' },
  { id: 3, title: 'Your study habits', subtitle: 'Be honest — this helps me calibrate' },
  { id: 4, title: 'Your schedule', subtitle: 'So I never bug you at the wrong time' },
  { id: 5, title: 'One last thing', subtitle: "What gets in your way most?" },
]

const STRUGGLE_OPTIONS = [
  { value: 'starting', label: '🚀 Getting started', desc: 'Opening the books is the hardest part' },
  { value: 'focus', label: '📱 Staying focused', desc: 'Distractions pull me away mid-session' },
  { value: 'understanding', label: '🧠 Understanding the material', desc: "The content itself feels too hard" },
]

const FREQUENCY_OPTIONS = [
  { value: 'daily', label: 'Almost every day' },
  { value: 'few_times', label: 'A few times a week' },
  { value: 'rarely', label: 'Rarely / barely at all' },
]

const TIME_OPTIONS = [
  { value: 'morning', label: '🌅 Morning' },
  { value: 'afternoon', label: '☀️ Afternoon' },
  { value: 'evening', label: '🌆 Evening' },
  { value: 'night', label: '🌙 Late night' },
]

const variants = {
  enter: { opacity: 0, x: 40 },
  center: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: -40 },
}

export default function OnboardingFlow() {
  const router = useRouter()
  const [step, setStep] = useState(1)
  const [loading, setLoading] = useState(false)
  const [newSubject, setNewSubject] = useState('')
  const [newExam, setNewExam] = useState<Partial<ExamDate>>({})

  const [data, setData] = useState<Partial<OnboardingData>>({
    subjects: [],
    examDates: [],
    minStudyMinutes: 10,
    dayEndTime: '23:59',
  })

  const update = (patch: Partial<OnboardingData>) => setData(d => ({ ...d, ...patch }))

  const addSubject = () => {
    if (!newSubject.trim()) return
    update({ subjects: [...(data.subjects ?? []), newSubject.trim()] })
    setNewSubject('')
  }

  const removeSubject = (i: number) =>
    update({ subjects: data.subjects?.filter((_, idx) => idx !== i) })

  const addExam = () => {
    if (!newExam.subject || !newExam.date) return
    update({ examDates: [...(data.examDates ?? []), newExam as ExamDate] })
    setNewExam({})
  }

  const removeExam = (i: number) =>
    update({ examDates: data.examDates?.filter((_, idx) => idx !== i) })

  const canNext = () => {
    if (step === 1) return !!(data.name?.trim())
    if (step === 2) return (data.subjects?.length ?? 0) > 0
    if (step === 3) return !!(data.studyFrequency) && !!(data.minStudyMinutes)
    if (step === 4) return !!(data.preferredTime) && !!(data.dayEndTime)
    if (step === 5) return !!(data.biggestStruggle)
    return true
  }

  const handleSubmit = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/onboard', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error)
      localStorage.setItem('studyAgentUserId', json.userId)
      toast.success("You're all set! Let's get started.")
      router.push('/')
    } catch {
      toast.error('Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const currentStep = STEPS[step - 1]

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-lg">
        {/* Header */}
        <div className="mb-8 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl"
            style={{ background: 'var(--primary-dim)' }}>
            <BookOpen size={20} style={{ color: 'var(--primary-light)' }} />
          </div>
          <div>
            <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
              Step {step} of {STEPS.length}
            </p>
            {/* Progress bar */}
            <div className="mt-1 h-1 w-40 rounded-full" style={{ background: 'var(--surface-3)' }}>
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{ width: `${(step / STEPS.length) * 100}%`, background: 'var(--primary)' }}
              />
            </div>
          </div>
        </div>

        {/* Step card */}
        <div className="rounded-2xl p-8" style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
          <AnimatePresence mode="wait">
            <motion.div key={step} variants={variants} initial="enter" animate="center" exit="exit"
              transition={{ duration: 0.25, ease: 'easeOut' }}>

              <h1 className="text-2xl font-semibold mb-1" style={{ color: 'var(--text)' }}>
                {currentStep.title}
              </h1>
              <p className="text-sm mb-8" style={{ color: 'var(--text-muted)' }}>
                {currentStep.subtitle}
              </p>

              {/* Step 1: Name */}
              {step === 1 && (
                <div>
                  <label className="block text-sm font-medium mb-2" style={{ color: 'var(--text-muted)' }}>
                    What should I call you?
                  </label>
                  <input
                    type="text"
                    value={data.name ?? ''}
                    onChange={e => update({ name: e.target.value })}
                    onKeyDown={e => e.key === 'Enter' && canNext() && setStep(2)}
                    placeholder="Your name or nickname"
                    autoFocus
                    className="input-field"
                  />
                </div>
              )}

              {/* Step 2: Subjects + Exams */}
              {step === 2 && (
                <div className="space-y-6">
                  <div>
                    <label className="block text-sm font-medium mb-2" style={{ color: 'var(--text-muted)' }}>
                      Subjects you're studying
                    </label>
                    <div className="flex gap-2 mb-3">
                      <input
                        type="text"
                        value={newSubject}
                        onChange={e => setNewSubject(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && addSubject()}
                        placeholder="e.g. H2 Chemistry"
                        className="input-field flex-1"
                      />
                      <button onClick={addSubject} className="btn-icon">
                        <Plus size={18} />
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {data.subjects?.map((s, i) => (
                        <span key={i} className="tag">
                          {s}
                          <button onClick={() => removeSubject(i)} className="ml-1.5 opacity-60 hover:opacity-100">
                            <X size={12} />
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-2" style={{ color: 'var(--text-muted)' }}>
                      Upcoming exams <span className="opacity-50">(optional)</span>
                    </label>
                    <div className="flex gap-2 mb-3">
                      <input
                        type="text"
                        value={newExam.subject ?? ''}
                        onChange={e => setNewExam(d => ({ ...d, subject: e.target.value }))}
                        placeholder="Subject"
                        className="input-field flex-1"
                      />
                      <input
                        type="date"
                        value={newExam.date ?? ''}
                        onChange={e => setNewExam(d => ({ ...d, date: e.target.value }))}
                        className="input-field w-36"
                        style={{ colorScheme: 'dark' }}
                      />
                      <button onClick={addExam} className="btn-icon"><Plus size={18} /></button>
                    </div>
                    <div className="space-y-1.5">
                      {data.examDates?.map((e, i) => (
                        <div key={i} className="flex items-center justify-between rounded-lg px-3 py-2"
                          style={{ background: 'var(--surface-3)', border: '1px solid var(--border)' }}>
                          <span className="text-sm">{e.subject}</span>
                          <div className="flex items-center gap-3">
                            <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{e.date}</span>
                            <button onClick={() => removeExam(i)} style={{ color: 'var(--text-faint)' }}>
                              <X size={14} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Step 3: Study habits */}
              {step === 3 && (
                <div className="space-y-6">
                  <div>
                    <label className="block text-sm font-medium mb-3" style={{ color: 'var(--text-muted)' }}>
                      How often do you currently study?
                    </label>
                    <div className="space-y-2">
                      {FREQUENCY_OPTIONS.map(opt => (
                        <button key={opt.value}
                          onClick={() => update({ studyFrequency: opt.value })}
                          className={`option-btn w-full text-left ${data.studyFrequency === opt.value ? 'option-btn-active' : ''}`}>
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-muted)' }}>
                      On your worst day, minimum study time you could manage?
                    </label>
                    <p className="text-xs mb-3" style={{ color: 'var(--text-faint)' }}>
                      Be honest — this sets your floor, not your ceiling.
                    </p>
                    <div className="flex items-center gap-3">
                      <input
                        type="range"
                        min={5} max={60} step={5}
                        value={data.minStudyMinutes ?? 10}
                        onChange={e => update({ minStudyMinutes: Number(e.target.value) })}
                        className="flex-1 accent-violet-500"
                      />
                      <span className="w-20 text-center font-semibold" style={{ color: 'var(--primary-light)' }}>
                        {data.minStudyMinutes} min
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Step 4: Schedule */}
              {step === 4 && (
                <div className="space-y-6">
                  <div>
                    <label className="block text-sm font-medium mb-3" style={{ color: 'var(--text-muted)' }}>
                      When do you prefer to study?
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {TIME_OPTIONS.map(opt => (
                        <button key={opt.value}
                          onClick={() => update({ preferredTime: opt.value as OnboardingData['preferredTime'] })}
                          className={`option-btn ${data.preferredTime === opt.value ? 'option-btn-active' : ''}`}>
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1" style={{ color: 'var(--text-muted)' }}>
                      When does your day usually end?
                    </label>
                    <p className="text-xs mb-3" style={{ color: 'var(--text-faint)' }}>
                      Studying before this time counts as the same day — no broken streaks for late nights.
                    </p>
                    <input
                      type="time"
                      value={data.dayEndTime ?? '23:59'}
                      onChange={e => update({ dayEndTime: e.target.value })}
                      className="input-field w-40"
                      style={{ colorScheme: 'dark' }}
                    />
                  </div>
                </div>
              )}

              {/* Step 5: Struggle */}
              {step === 5 && (
                <div className="space-y-2">
                  {STRUGGLE_OPTIONS.map(opt => (
                    <button key={opt.value}
                      onClick={() => update({ biggestStruggle: opt.value as OnboardingData['biggestStruggle'] })}
                      className={`option-btn w-full text-left ${data.biggestStruggle === opt.value ? 'option-btn-active' : ''}`}>
                      <span className="block font-medium">{opt.label}</span>
                      <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{opt.desc}</span>
                    </button>
                  ))}
                </div>
              )}

            </motion.div>
          </AnimatePresence>

          {/* Footer */}
          <div className="mt-8 flex justify-between items-center">
            {step > 1 ? (
              <button onClick={() => setStep(s => s - 1)}
                className="text-sm" style={{ color: 'var(--text-muted)' }}>
                ← Back
              </button>
            ) : <div />}

            {step < STEPS.length ? (
              <button
                onClick={() => setStep(s => s + 1)}
                disabled={!canNext()}
                className="btn-primary flex items-center gap-2">
                Continue
                <ChevronRight size={16} />
              </button>
            ) : (
              <button
                onClick={handleSubmit}
                disabled={!canNext() || loading}
                className="btn-primary flex items-center gap-2">
                {loading ? 'Setting up...' : "Let's go →"}
              </button>
            )}
          </div>
        </div>
      </div>

      <style jsx>{`
        .input-field {
          width: 100%;
          background: var(--surface-3);
          border: 1px solid var(--border);
          border-radius: 10px;
          padding: 10px 14px;
          color: var(--text);
          font-size: 14px;
          outline: none;
          transition: border-color 0.15s;
        }
        .input-field:focus { border-color: var(--primary); }
        .input-field::placeholder { color: var(--text-faint); }

        .btn-icon {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 42px;
          height: 42px;
          background: var(--primary-dim);
          border: 1px solid var(--primary);
          border-radius: 10px;
          color: var(--primary-light);
          cursor: pointer;
          transition: background 0.15s;
          flex-shrink: 0;
        }
        .btn-icon:hover { background: var(--primary); }

        .btn-primary {
          background: var(--primary);
          color: white;
          font-weight: 500;
          font-size: 14px;
          padding: 10px 20px;
          border-radius: 10px;
          cursor: pointer;
          transition: opacity 0.15s;
        }
        .btn-primary:disabled { opacity: 0.4; cursor: not-allowed; }
        .btn-primary:not(:disabled):hover { opacity: 0.9; }

        .option-btn {
          padding: 12px 16px;
          background: var(--surface-3);
          border: 1px solid var(--border);
          border-radius: 10px;
          color: var(--text);
          font-size: 14px;
          cursor: pointer;
          transition: all 0.15s;
        }
        .option-btn:hover { border-color: var(--primary); }
        .option-btn-active {
          background: var(--primary-dim);
          border-color: var(--primary);
          color: var(--primary-light);
        }

        .tag {
          display: inline-flex;
          align-items: center;
          padding: 4px 10px;
          background: var(--primary-dim);
          border: 1px solid var(--primary);
          border-radius: 20px;
          font-size: 13px;
          color: var(--primary-light);
        }
      `}</style>
    </div>
  )
}
