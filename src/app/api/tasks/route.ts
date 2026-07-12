import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export const runtime = 'nodejs'

function today() { return new Date().toISOString().slice(0, 10) }
function cors(response: NextResponse) {
  response.headers.set('Access-Control-Allow-Origin', '*')
  response.headers.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
  response.headers.set('Access-Control-Allow-Headers', 'Content-Type')
  return response
}

export function OPTIONS() { return cors(new NextResponse(null, { status: 204 })) }

// Prototype endpoint: userId is supplied by the extension. Add authentication before production use.
export async function GET(req: NextRequest) {
  const userId = req.nextUrl.searchParams.get('userId')
  const dateKey = req.nextUrl.searchParams.get('date') || today()
  if (!userId) return cors(NextResponse.json({ error: 'Missing userId' }, { status: 400 }))
  const tasks = await db.dailyTask.findMany({ where: { userId, dateKey }, orderBy: { createdAt: 'asc' } })
  return cors(NextResponse.json({ tasks, dateKey }))
}

export async function POST(req: NextRequest) {
  try {
    const { userId, action, title, taskId, completed, dateKey = today() } = await req.json()
    if (!userId || !action) return cors(NextResponse.json({ error: 'Missing userId or action' }, { status: 400 }))
    if (action === 'create') {
      if (typeof title !== 'string' || !title.trim()) return cors(NextResponse.json({ error: 'A task title is required' }, { status: 400 }))
      const task = await db.dailyTask.create({ data: { userId, title: title.trim().slice(0, 160), dateKey } })
      return cors(NextResponse.json({ task }, { status: 201 }))
    }
    if (action === 'toggle' && typeof taskId === 'string') {
      const task = await db.dailyTask.updateMany({ where: { id: taskId, userId }, data: { completed: Boolean(completed) } })
      if (!task.count) return cors(NextResponse.json({ error: 'Task not found' }, { status: 404 }))
      return cors(NextResponse.json({ ok: true }))
    }
    return cors(NextResponse.json({ error: 'Unsupported action' }, { status: 400 }))
  } catch (error) {
    console.error('Task API error:', error)
    return cors(NextResponse.json({ error: 'Unable to update task' }, { status: 500 }))
  }
}
