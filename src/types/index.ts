// src/types/index.ts

export type Mood = 'motivated' | 'neutral' | 'tired'
export type StudyStruggle = 'starting' | 'focus' | 'understanding'
export type PreferredTime = 'morning' | 'afternoon' | 'evening' | 'night'

export interface ExamDate {
  subject: string
  date: string // ISO string
}

export interface OnboardingData {
  name: string
  subjects: string[]
  examDates: ExamDate[]
  studyFrequency: string
  minStudyMinutes: number
  preferredTime: PreferredTime
  dayEndTime: string
  biggestStruggle: StudyStruggle
}

export interface UserProfile {
  id: string
  name: string | null
  subjects: string[]
  examDates: ExamDate[]
  minStudyMinutes: number
  preferredTime: string | null
  dayEndTime: string
  biggestStruggle: string | null
  onboardingDone: boolean
  baselineMinutes: number
  lastMood: string | null
  consecutiveTired: number
  currentStreak: number
  longestStreak: number
  lastStudyDate: string | null
}

export interface StudySession {
  id: string
  createdAt: string
  durationMinutes: number
  mood: Mood
  tasksCompleted: number
  tasksTotal: number
  subjects: string[]
  onChain: boolean
}

export interface QuizResult {
  id: string
  createdAt: string
  subject: string
  chapter: string
  score: number
  total: number
  weakTopics: string[]
}

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  createdAt?: string
}

export interface SessionLogPayload {
  userId: string
  durationMinutes: number
  mood: Mood
  tasksCompleted: number
  tasksTotal: number
  subjects: string[]
  notes?: string
}
