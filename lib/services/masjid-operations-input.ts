import { createHash } from 'node:crypto'

const categories = ['Prayer', 'Education', 'Youth', 'Family', 'Community']
const clock = /^(?:[01]\d|2[0-3]):[0-5]\d$/
const token = /^[\w.:-]{1,120}$/

export function httpsUrl(value: unknown) {
  if (typeof value !== 'string' || value.length > 1500) return null
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : null
  } catch { return null }
}

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Expected an object')
  return value as Record<string, unknown>
}

function field(value: unknown, name: string, maximum = 200) {
  if (typeof value !== 'string' || !value.trim() || value.length > maximum) throw new Error('Invalid ' + name)
  return value.trim()
}

function isoDate(value: unknown) {
  const date = field(value, 'date', 10)
  const parsed = new Date(date + 'T00:00:00Z')
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(+parsed) || parsed.toISOString().slice(0, 10) !== date) {
    throw new Error('Invalid event date')
  }
  return date
}

export function dateInZone(date: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(date)
  return ['year', 'month', 'day'].map(type => parts.find(part => part.type === type)?.value).join('-')
}

export function readOperationsFeed(value: unknown, config: { masjidId: string; url: string; timeZone: string }) {
  const feed = record(value)
  if (!Array.isArray(feed.events) || feed.events.length > 100) throw new Error('Expected up to 100 events')
  const issues: string[] = []
  const events = new Map<string, {
    id: string; title?: string; date?: string; start_time?: string; end_time?: string;
    category?: string; location?: string; description?: string; details?: string;
    status: 'scheduled' | 'canceled'; masjid_id: string; source_url: string;
    registration_url?: string | null; time_zone: string
  }>()
  const duplicateIds = new Set<string>()
  for (const [index, raw] of feed.events.entries()) {
    try {
      const item = record(raw)
      const uid = field(item.uid, 'event UID', 120)
      if (!token.test(uid)) throw new Error('Invalid event UID')
      const id = 'ops-' + createHash('sha256').update(JSON.stringify([config.masjidId, uid])).digest('hex').slice(0, 28)
      const rawSource = item.sourceUrl == null ? config.url : httpsUrl(item.sourceUrl)
      if (!rawSource) throw new Error('Invalid announcement URL')
      const source = { id, masjid_id: config.masjidId, source_url: rawSource, time_zone: config.timeZone }
      const status = item.status ?? 'scheduled'
      if (status !== 'scheduled' && status !== 'canceled') throw new Error('Invalid event status')
      if (events.has(id) || duplicateIds.has(id)) {
        events.delete(id)
        duplicateIds.add(id)
        throw new Error('Conflicting records for one event UID')
      }
      if (status === 'canceled') {
        events.set(id, { ...source, status })
        continue
      }
      const start = field(item.startTime, 'start time', 5)
      const end = field(item.endTime, 'end time', 5)
      if (!clock.test(start) || !clock.test(end) || end <= start) throw new Error('Invalid same-day event times')
      const category = field(item.category, 'category')
      if (!categories.includes(category)) throw new Error('Unknown event category')
      const registration = item.registrationUrl == null ? null : httpsUrl(item.registrationUrl)
      if (item.registrationUrl != null && !registration) throw new Error('Invalid registration URL')
      events.set(id, { ...source, status, category, title: field(item.title, 'title'), date: isoDate(item.date),
        start_time: start, end_time: end, location: field(item.location, 'location'), registration_url: registration,
        description: item.description == null || item.description === '' ? '' : field(item.description, 'description', 1200),
        details: item.details == null || item.details === '' ? '' : field(item.details, 'details', 4000),
      })
    } catch (error) { issues.push('Event ' + (index + 1) + ': ' + (error as Error).message) }
  }
  const fingerprints = new Map<string, string>()
  for (const event of events.values()) {
    if (!event.title) continue
    const key = JSON.stringify([event.title.toLowerCase().replace(/\s+/g, ' '), event.date, event.start_time])
    const duplicate = fingerprints.get(key)
    if (duplicate) {
      events.delete(duplicate)
      events.delete(event.id)
      issues.push('Potential duplicate events for ' + event.date)
    } else fingerprints.set(key, event.id)
  }
  let profile: Record<string, unknown> | undefined
  if (feed.profile != null) {
    try {
      const source = record(feed.profile)
      const result: Record<string, unknown> = {}
      for (const key of ['address', 'phone', 'hours', 'jummah', 'iqamah'] as const) {
        if (source[key] != null) result[key] = field(source[key], key, key === 'iqamah' || key === 'jummah' ? 600 : 240)
      }
      if (source.website != null) {
        const link = httpsUrl(source.website)
        if (!link) throw new Error('Invalid official website')
        result.website = link
      }
      if (Object.keys(result).length) profile = result
    } catch (error) { issues.push('Masjid profile: ' + (error as Error).message) }
  }
  return { events: [...events.values()], profile, issues }
}
