import { generateAnswer } from '@/lib/services/assistant-ai'
import { allowAssistantRequest } from '@/lib/services/assistant-limit'
import { POST as speak } from '@/app/api/assistant/voice/route'

const siteOrigin = 'https://connect-to-god.tintedmoon.chatgpt.site'
const cors = { 'Access-Control-Allow-Origin': siteOrigin, Vary: 'Origin', 'Cache-Control': 'no-store' }

export function OPTIONS(request: Request) {
  if (request.headers.get('origin') !== siteOrigin) return new Response(null, { status: 403 })
  return new Response(null, { status: 204, headers: {
    ...cors, 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Allow-Headers': 'Content-Type',
  } })
}

export async function POST(request: Request) {
  if (request.headers.get('origin') !== siteOrigin) return new Response(null, { status: 403 })
  const json = (data: object, status = 200) => Response.json(data, { status, headers: cors })
  if (request.headers.get('content-type')?.split(';')[0] !== 'application/json') {
    return json({ error: 'Expected JSON' }, 415)
  }
  if (!allowAssistantRequest(request, 'connect-to-god', 8)) return json({ error: 'Please wait and try again.' }, 429)

  const body = await request.text()
  if (new TextEncoder().encode(body).byteLength > 6500) return json({ error: 'Message is too long.' }, 413)
  let input
  try { input = JSON.parse(body) } catch { return json({ error: 'Invalid request.' }, 400) }
  const text = typeof input?.text === 'string' ? input.text.trim() : ''
  if (!text || text.length > (input?.action === 'speak' ? 1500 : 240)) {
    return json({ error: 'Check the length of your message.' }, 400)
  }

  if (input.action === 'speak') {
    const headers = new Headers(request.headers)
    headers.set('origin', new URL(request.url).origin)
    headers.delete('content-length')
    const voiceRequest = new Request(request.url, { method: 'POST', headers,
      body: JSON.stringify({ text, language: 'en', speaker: 'arif' }),
    })
    const response = await speak(voiceRequest)
    const responseHeaders = new Headers(response.headers)
    for (const [name, value] of Object.entries(cors)) responseHeaders.set(name, value)
    return new Response(response.body, { status: response.status, headers: responseHeaders })
  }

  if (input.action !== 'answer') return json({ error: 'Unknown action.' }, 400)
  if (process.env.ASSISTANT_PAID_SERVICES !== 'true' && process.env.ASSISTANT_PAID_VOICE !== 'true') {
    return json({ error: 'AI replies are temporarily unavailable.' }, 503)
  }
  try {
    return json({ answer: await generateAnswer(text, 'en') })
  } catch {
    return json({ error: 'AI replies are temporarily unavailable.' }, 503)
  }
}
