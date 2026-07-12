// src/app/api/onboard/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { z } from 'zod'

const onboardSchema = z.object({
  name: z.string().min(1),
  subjects: z.array(z.string()).min(1),
  examDates: z.array(z.object({ subject: z.string(), date: z.string() })),
  studyFrequency: z.string(),
  minStudyMinutes: z.number().min(1).max(480),
  preferredTime: z.string(),
  dayEndTime: z.string(),
  biggestStruggle: z.string(),
})

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const data = onboardSchema.parse(body)

    const user = await db.user.create({
      data: {
        name: data.name,
        subjects: data.subjects,
        examDates: data.examDates,
        studyFrequency: data.studyFrequency,
        minStudyMinutes: data.minStudyMinutes,
        preferredTime: data.preferredTime,
        dayEndTime: data.dayEndTime,
        biggestStruggle: data.biggestStruggle,
        baselineMinutes: data.minStudyMinutes, // start at their minimum
        onboardingDone: true,
      },
    })

    return NextResponse.json({ userId: user.id, success: true })
  } catch (error) {
    console.error('Onboard error:', error)
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors }, { status: 400 })
    }
    return NextResponse.json({ error: 'Failed to create user' }, { status: 500 })
  }
}
