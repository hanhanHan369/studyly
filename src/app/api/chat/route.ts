// src/app/api/chat/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { anthropic, MODEL, MAX_TOKENS } from '@/lib/anthropic'
import { db } from '@/lib/db'
import { buildSystemPrompt } from '@/lib/system-prompt'
import { retrieveStudyContext } from '@/lib/pinecone'
import type { ExamDate, StudySession, QuizResult } from '@/types'

export const runtime = 'nodejs'

export async function POST(req: NextRequest) {
  try {
    const { userId, message } = await req.json()

    if (!userId || !message) {
      return NextResponse.json({ error: 'Missing userId or message' }, { status: 400 })
    }

    // Load user with recent history
    const user = await db.user.findUnique({
      where: { id: userId },
      include: {
        sessions: {
          orderBy: { createdAt: 'desc' },
          take: 7,
        },
        quizResults: {
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
        messages: {
          orderBy: { createdAt: 'asc' },
          take: 30, // last 30 messages for context window
        },
      },
    })

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // Build message history for Claude
    const history = user.messages.map(m => ({
      role: m.role as 'user' | 'assistant',
      content: m.content,
    }))

    // Add new user message to history
    history.push({ role: 'user', content: message })

    // Save user message to DB
    await db.message.create({
      data: { userId, role: 'user', content: message },
    })

    // Build dynamic system prompt with user context
    const systemPrompt = buildSystemPrompt(
      {
        ...user,
        examDates: user.examDates as unknown as ExamDate[],
        lastStudyDate: user.lastStudyDate?.toISOString() ?? null,
      },
      user.sessions.map(s => ({
        ...s,
        createdAt: s.createdAt.toISOString(),
        mood: s.mood as StudySession['mood'],
      })),
      user.quizResults.map(q => ({
        ...q,
        createdAt: q.createdAt.toISOString(),
      })) as QuizResult[]
    )

    // Retrieve only this student's notes. A missing Pinecone configuration leaves chat usable.
    let sources: Awaited<ReturnType<typeof retrieveStudyContext>> = []
    try {
      sources = await retrieveStudyContext(userId, message)
    } catch (error) {
      console.error('RAG retrieval error:', error)
    }
    const sourceContext = sources.length
      ? `\n\nUPLOADED STUDY MATERIAL (retrieved excerpts):\n${sources.map((source, index) => `[${index + 1}] ${source.filename}\n${source.text}`).join('\n\n')}\n\nWhen the request asks for quiz questions, flashcards, factual explanations, or tasks based on notes, use only the material above. Do not invent details. State when the supplied excerpts do not support an answer, and cite sources as [Source: filename].`
      : ''

    // Stream response from Claude
    let fullResponse = ''

    const stream = await anthropic.messages.create({
      model: MODEL,
      max_tokens: MAX_TOKENS,
      system: `${systemPrompt}${sourceContext}`,
      messages: history,
      stream: true,
    })

    const encoder = new TextEncoder()

    const readable = new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of stream) {
            if (
              chunk.type === 'content_block_delta' &&
              chunk.delta.type === 'text_delta'
            ) {
              const text = chunk.delta.text
              fullResponse += text
              controller.enqueue(
                encoder.encode(`data: ${JSON.stringify({ text })}\n\n`)
              )
            }
          }

          // Save complete assistant response
          await db.message.create({
            data: { userId, role: 'assistant', content: fullResponse },
          })

          controller.enqueue(encoder.encode('data: [DONE]\n\n'))
          controller.close()
        } catch (err) {
          controller.error(err)
        }
      },
    })

    return new Response(readable, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
      },
    })
  } catch (error) {
    console.error('Chat API error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
