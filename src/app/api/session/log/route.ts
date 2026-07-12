// src/app/api/session/log/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { z } from 'zod'
import { differenceInDays, isToday, isYesterday } from 'date-fns'
import { keccak256, toBytes } from 'viem'

const sessionSchema = z.object({
  userId: z.string(),
  durationMinutes: z.number().min(1),
  mood: z.enum(['motivated', 'neutral', 'tired']),
  tasksCompleted: z.number().min(0),
  tasksTotal: z.number().min(0),
  subjects: z.array(z.string()),
  notes: z.string().optional(),
})

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const data = sessionSchema.parse(body)

    const user = await db.user.findUnique({ where: { id: data.userId } })
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 })

    // --- Streak logic ---
    const now = new Date()
    let newStreak = user.currentStreak
    const lastStudy = user.lastStudyDate

    if (!lastStudy) {
      newStreak = 1
    } else if (isToday(lastStudy)) {
      // Already logged today — streak unchanged
      newStreak = user.currentStreak
    } else if (isYesterday(lastStudy)) {
      // Consecutive day — extend streak
      newStreak = user.currentStreak + 1
    } else {
      const dayGap = differenceInDays(now, lastStudy)
      // Check against user's day-end time for late-night tolerance
      // Simple rule: if gap is > 1 day, reset streak
      newStreak = dayGap <= 1 ? user.currentStreak + 1 : 1
    }

    // --- Baseline (progressive overload) ---
    const allTasksDone = data.tasksCompleted >= data.tasksTotal
    let newBaseline = user.baselineMinutes

    if (allTasksDone && data.durationMinutes >= user.baselineMinutes) {
      // Successful session → increment
      if (newBaseline < 20) newBaseline += 5
      else if (newBaseline < 60) newBaseline += 10
      else if (newBaseline < 120) newBaseline += 15
      else newBaseline += 20
    } else if (!allTasksDone && data.tasksCompleted < data.tasksTotal / 2) {
      // Struggled significantly → reduce slightly
      newBaseline = Math.max(user.minStudyMinutes, newBaseline - 5)
    }
    // Partial completion → hold baseline

    // --- Tired day counter ---
    let newConsecutiveTired = user.consecutiveTired
    if (data.mood === 'tired') {
      newConsecutiveTired += 1
    } else {
      newConsecutiveTired = 0
    }

    // --- Save session ---
    const session = await db.studySession.create({
      data: {
        userId: data.userId,
        durationMinutes: data.durationMinutes,
        mood: data.mood,
        tasksCompleted: data.tasksCompleted,
        tasksTotal: data.tasksTotal,
        subjects: data.subjects,
        notes: data.notes,
      },
    })

    // --- Update user stats ---
    await db.user.update({
      where: { id: data.userId },
      data: {
        lastStudyDate: now,
        currentStreak: newStreak,
        longestStreak: Math.max(newStreak, user.longestStreak),
        baselineMinutes: newBaseline,
        lastMood: data.mood,
        consecutiveTired: newConsecutiveTired,
      },
    })

    const contentHash = generateContentHash(session.id, data)
    await db.studySession.update({ where: { id: session.id }, data: { contentHash } })

    return NextResponse.json({
      success: true,
      sessionId: session.id,
      newStreak,
      newBaseline,
      // Return the content hash for Phase 3 blockchain logging
      contentHash,
    })
  } catch (error) {
    console.error('Session log error:', error)
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors }, { status: 400 })
    }
    return NextResponse.json({ error: 'Failed to log session' }, { status: 500 })
  }
}

// Phase 3: Simple hash placeholder (replace with ethers.js keccak256 in Phase 3)
function generateContentHash(sessionId: string, data: z.infer<typeof sessionSchema>): string {
  const content = JSON.stringify({
    sessionId,
    userId: data.userId,
    duration: data.durationMinutes,
    mood: data.mood,
    tasks: `${data.tasksCompleted}/${data.tasksTotal}`,
    timestamp: new Date().toISOString(),
  })
  // Simple base64 for now — Phase 3 replaces with keccak256
  return keccak256(toBytes(content))
}
