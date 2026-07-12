import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { chunkText, extractText, validateStudyFile } from '@/lib/documents'
import { indexStudyChunks } from '@/lib/pinecone'

export const runtime = 'nodejs'

export async function GET(req: NextRequest) {
  const userId = req.nextUrl.searchParams.get('userId')
  if (!userId) return NextResponse.json({ error: 'Missing userId' }, { status: 400 })
  return NextResponse.json({ documents: await db.studyDocument.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } }) })
}

export async function POST(req: NextRequest) {
  try {
    const data = await req.formData(); const userId = data.get('userId'); const file = data.get('file')
    if (typeof userId !== 'string' || !(file instanceof File)) return NextResponse.json({ error: 'userId and file are required.' }, { status: 400 })
    if (!await db.user.findUnique({ where: { id: userId }, select: { id: true } })) return NextResponse.json({ error: 'User not found.' }, { status: 404 })
    validateStudyFile(file)
    const chunks = chunkText(await extractText(file))
    if (!chunks.length) return NextResponse.json({ error: 'No readable study text was found in this file.' }, { status: 422 })
    const document = await db.studyDocument.create({ data: { userId, filename: file.name, mimeType: file.type || 'application/octet-stream', sizeBytes: file.size, chunkCount: chunks.length } })
    try { await indexStudyChunks(userId, document.id, file.name, chunks) }
    catch (error) { await db.studyDocument.delete({ where: { id: document.id } }); throw error }
    return NextResponse.json({ document }, { status: 201 })
  } catch (error) {
    console.error('Document upload error:', error)
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Unable to process file.' }, { status: 500 })
  }
}
