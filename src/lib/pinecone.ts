import { Pinecone } from '@pinecone-database/pinecone'

const apiKey = process.env.PINECONE_API_KEY
const indexName = process.env.PINECONE_INDEX_NAME

function client() {
  if (!apiKey || !indexName) throw new Error('Pinecone is not configured. Add PINECONE_API_KEY and PINECONE_INDEX_NAME to .env.local.')
  return new Pinecone({ apiKey })
}

type Embedded = { values: number[] }

async function embed(texts: string[], inputType: 'passage' | 'query') {
  const result = await client().inference.embed({ model: 'multilingual-e5-large', inputs: texts, parameters: { inputType, truncate: 'END' } })
  return result.data as unknown as Embedded[]
}

export async function indexStudyChunks(userId: string, documentId: string, filename: string, chunks: string[]) {
  const index = client().index(indexName!).namespace(userId)
  // Pinecone inference and upsert calls have per-request record limits.
  for (let start = 0; start < chunks.length; start += 96) {
    const batch = chunks.slice(start, start + 96)
    const embeddings = await embed(batch, 'passage')
    await index.upsert({ records: embeddings.map((embedding, offset) => ({
      id: `${documentId}-${start + offset}`, values: embedding.values,
      metadata: { documentId, filename, chunkIndex: start + offset, text: batch[offset] },
    })) })
  }
}

export interface RetrievedSource { filename: string; text: string; score: number }

export async function retrieveStudyContext(userId: string, query: string, topK = 5): Promise<RetrievedSource[]> {
  if (!apiKey || !indexName) return []
  const [embedding] = await embed([query], 'query')
  const result = await client().index(indexName).namespace(userId).query({ vector: embedding.values, topK, includeMetadata: true })
  return result.matches.flatMap(match => {
    const metadata = match.metadata as Record<string, unknown> | undefined
    return typeof metadata?.text === 'string' && typeof metadata.filename === 'string'
      ? [{ filename: metadata.filename, text: metadata.text, score: match.score ?? 0 }] : []
  })
}
