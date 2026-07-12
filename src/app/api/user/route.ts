// src/app/api/user/[userId]/route.ts - we'll put this in the right location
// src/app/api/user/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function GET(req: NextRequest) {
  const userId = req.nextUrl.searchParams.get('userId')
  if (!userId) return NextResponse.json({ error: 'Missing userId' }, { status: 400 })

  const user = await db.user.findUnique({
    where: { id: userId },
    include: {
      sessions: {
        orderBy: { createdAt: 'desc' },
        take: 7,
      },
      quizResults: {
        orderBy: { createdAt: 'desc' },
        take: 5,
      },
    },
  })

  if (!user) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  return NextResponse.json({ user })
}
