import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'

const schema = z.object({
  userId: z.string(), sessionId: z.string(), contentHash: z.string().regex(/^0x[0-9a-fA-F]{64}$/),
  txHash: z.string().regex(/^0x[0-9a-fA-F]{64}$/), walletAddress: z.string().regex(/^0x[0-9a-fA-F]{40}$/),
})

export async function POST(req: NextRequest) {
  try {
    const data = schema.parse(await req.json())
    const session = await db.studySession.updateMany({ where: { id: data.sessionId, userId: data.userId }, data: { contentHash: data.contentHash, txHash: data.txHash, onChain: true } })
    if (!session.count) return NextResponse.json({ error: 'Session not found' }, { status: 404 })
    await db.user.update({ where: { id: data.userId }, data: { walletAddress: data.walletAddress.toLowerCase() } })
    return NextResponse.json({ ok: true })
  } catch (error) {
    return NextResponse.json({ error: error instanceof z.ZodError ? 'Invalid verification data' : 'Unable to save verification' }, { status: 400 })
  }
}
