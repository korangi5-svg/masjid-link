import { getEventById } from '@/lib/services/events'
import { eventStructuredData } from '@/lib/services/event-schema'

export const dynamic = 'force-dynamic'

function escapeText(text: string) {
  return text.replace(/\\/g, '\\\\').replace(/\r\n|\r|\n/g, '\\n').replace(/[;,]/g, character => '\\' + character)
}

function icsTime(value: string) {
  return new Date(value).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
}

function fold(line: string) {
  const encoder = new TextEncoder()
  let count = 0
  let result = ''
  for (const character of line) {
    const bytes = encoder.encode(character).length
    if (count + bytes > 75) {
      result += '\r\n '
      count = 1
    }
    result += character
    count += bytes
  }
  return result
}

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const event = await getEventById(id)
  const schema = event && eventStructuredData(event)
  if (!event || !schema) return new Response('Calendar download is unavailable for this event.', { status: 404 })

  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Masjid Link//Events//EN', 'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT', 'UID:' + encodeURIComponent(event.id) + '@masjid-link.vercel.app',
    'DTSTAMP:' + icsTime(new Date().toISOString()), 'DTSTART:' + icsTime(schema.startDate), 'DTEND:' + icsTime(schema.endDate),
    'SUMMARY:' + escapeText(event.title), 'DESCRIPTION:' + escapeText(event.description),
    'LOCATION:' + escapeText(event.location), 'URL:' + schema.url, 'END:VEVENT', 'END:VCALENDAR',
  ]

  return new Response(lines.map(fold).join('\r\n') + '\r\n', {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': 'attachment; filename="masjid-link-event.ics"',
      'Cache-Control': 'no-store',
    },
  })
}
