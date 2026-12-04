import { allowAssistantRequest } from '@/lib/services/assistant-limit'

export const runtime = 'nodejs'

const maxBytes = 12_000

// meSpeak generates speech locally on the server and never sends reply text to a provider.
const speech = require('mespeak') as {
  loadConfig(data: unknown): void
  loadVoice(data: unknown): void
  speak(text: string, options: { rawdata: 'buffer'; variant: 'm3' }): Buffer | null
}

speech.loadConfig(require('mespeak/src/mespeak_config.json'))
speech.loadVoice(require('mespeak/voices/en/en-us.json'))

export async function POST(request: Request) {
  const origin = request.headers.get('origin')
  if (origin && origin !== new URL(request.url).origin) return new Response(null, { status: 403 })
  if (request.headers.get('content-type')?.split(';')[0] !== 'text/plain') {
    return new Response(null, { status: 415 })
  }
  if (Number(request.headers.get('content-length')) > maxBytes) return new Response(null, { status: 413 })
  if (!allowAssistantRequest(request, 'arif-read-aloud', 20)) return new Response(null, { status: 429 })

  const bytes = await request.arrayBuffer()
  if (bytes.byteLength > maxBytes) return new Response(null, { status: 413 })
  const text = new TextDecoder().decode(bytes).trim()
  if (!text) return new Response(null, { status: 400 })

  try {
    const audio = speech.speak(text, { rawdata: 'buffer', variant: 'm3' })
    if (audio && audio.length > 44) {
      return new Response(Uint8Array.from(audio), {
        headers: { 'Content-Type': 'audio/wav', 'Cache-Control': 'no-store' },
      })
    }
  } catch {
    // The client keeps the text reply visible when audio generation fails.
  }

  return new Response(null, { status: 503 })
}
