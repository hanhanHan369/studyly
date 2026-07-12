import mammoth from 'mammoth'
import JSZip from 'jszip'
import { PDFParse } from 'pdf-parse'

const MAX_FILE_BYTES = 10 * 1024 * 1024
export const supportedMimeTypes = new Set(['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/vnd.openxmlformats-officedocument.presentationml.presentation'])

export function validateStudyFile(file: File) {
  const extension = file.name.split('.').pop()?.toLowerCase()
  if (!supportedMimeTypes.has(file.type) && !['pdf', 'docx', 'pptx'].includes(extension ?? '')) throw new Error('Only PDF, DOCX, and PPTX files are supported.')
  if (file.size === 0) throw new Error('The selected file is empty.')
  if (file.size > MAX_FILE_BYTES) throw new Error('Files must be 10 MB or smaller.')
}

export async function extractText(file: File): Promise<string> {
  const buffer = Buffer.from(await file.arrayBuffer())
  const extension = file.name.split('.').pop()?.toLowerCase()
  if (file.type === 'application/pdf' || extension === 'pdf') {
    const parser = new PDFParse({ data: buffer })
    try { return (await parser.getText()).text } finally { await parser.destroy() }
  }
  if (file.type.includes('wordprocessingml') || extension === 'docx') return (await mammoth.extractRawText({ buffer })).value
  const zip = await JSZip.loadAsync(buffer)
  const paths = Object.keys(zip.files).filter(path => /^ppt\/slides\/slide\d+\.xml$/.test(path))
  const slides = await Promise.all(paths.map(async path => {
    const xml = await zip.file(path)!.async('text')
    return [...xml.matchAll(/<a:t>([\s\S]*?)<\/a:t>/g)].map(match => decodeXml(match[1])).join(' ')
  }))
  return slides.join('\n\n')
}

function decodeXml(value: string) { return value.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'") }

export function chunkText(text: string, chunkSize = 1000, overlap = 180): string[] {
  const clean = text.replace(/\s+/g, ' ').trim(); const chunks: string[] = []
  for (let start = 0; start < clean.length; start += chunkSize - overlap) {
    const slice = clean.slice(start, start + chunkSize); const boundary = slice.lastIndexOf('. ')
    const end = boundary > chunkSize * 0.55 ? boundary + 1 : slice.length; const chunk = slice.slice(0, end).trim()
    if (chunk.length >= 80) chunks.push(chunk)
    if (start + end >= clean.length) break
    start += end - (chunkSize - overlap)
  }
  return chunks
}
