import type { CommunityEvent } from '@/lib/types'

function toClock(value: string) {
  const match = /^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i.exec(value.trim())
  if (!match) return null
  const [, hour, minutes, period] = match
  const hours = Number(hour)
  if (Number(minutes) > 59 || (period ? hours < 1 || hours > 12 : hours > 23)) return null
  const hour24 = period ? hours % 12 + (period.toUpperCase() === 'PM' ? 12 : 0) : hours
  return String(hour24).padStart(2, '0') + ':' + minutes
}

export function eventStructuredData(event: CommunityEvent) {
  const start = toClock(event.startTime)
  const end = toClock(event.endTime)
  if (!start || !end || end <= start || !event.sourceUrl?.startsWith('https://') || !event.location.trim()) return null
  const localOffset = new Intl.DateTimeFormat('en', { timeZone: 'America/Toronto', timeZoneName: 'longOffset' })
    .formatToParts(new Date(event.date + 'T12:00:00Z')).find(part => part.type === 'timeZoneName')?.value.replace('GMT', '')
  if (!localOffset) return null
  return {
    '@context': 'https://schema.org', '@type': 'Event',
    name: event.title, description: event.description,
    startDate: event.date + 'T' + start + ':00' + localOffset,
    endDate: event.date + 'T' + end + ':00' + localOffset,
    eventStatus: 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    location: { '@type': 'Place', name: event.location, address: event.location + ', Ontario, Canada' },
    url: 'https://masjid-link.vercel.app/events/' + encodeURIComponent(event.id), sameAs: event.sourceUrl,
  }
}
