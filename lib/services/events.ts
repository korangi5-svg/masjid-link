import { mockEvents } from '@/lib/data/events'
import { getSupabase } from '@/lib/supabase'
import type { CommunityEvent } from '@/lib/types'

const allowedMasjids = ['abu-huraira-center', 'masjid-darus-salaam-overlea', 'toronto-islamic-centre', 'agincourt-muslim-association', 'masjid-al-faisal']
const torontoClock = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Toronto', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
})

function isPublicEvent(row: EventRow, now: Date) {
  if (row.archived || row.status === 'canceled') return false
  const parts = Object.fromEntries(torontoClock.formatToParts(now).map(part => [part.type, part.value]))
  const today = [parts.year, parts.month, parts.day].join('-')
  if (row.date < today) return false
  const match = /^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i.exec(row.end_time.trim())
  if (!match) return false
  const hours = Number(match[1])
  const minutes = Number(match[2])
  const period = match[3]?.toUpperCase()
  if (minutes > 59 || (period ? hours < 1 || hours > 12 : hours > 23)) return false
  const endHour = period ? hours % 12 + (period === 'PM' ? 12 : 0) : hours
  return row.date > today || Number(parts.hour) * 60 + Number(parts.minute) < endHour * 60 + minutes
}

interface EventRow {
  id: string
  title: string
  category: CommunityEvent['category']
  date: string
  start_time: string
  end_time: string
  location: string
  masjid_id: string
  description: string
  details: string
  source_url?: string | null
  archived?: boolean
  status?: string
}

function toEvent(row: EventRow): CommunityEvent {
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    date: row.date,
    startTime: row.start_time,
    endTime: row.end_time,
    location: row.location,
    masjidId: row.masjid_id,
    description: row.description,
    details: row.details,
    sourceUrl: row.source_url ?? undefined,
  }
}

// With Supabase connected, its events are the source of truth (even when empty); sample data is only for unconfigured previews.
export async function getEvents(): Promise<CommunityEvent[]> {
  const supabase = getSupabase()
  if (!supabase) return [...mockEvents].sort((a, b) => a.date.localeCompare(b.date))

  const { data, error } = await supabase.from('events').select('*').in('masjid_id', allowedMasjids).order('date')
  if (error) {
    console.error('[events] Supabase read failed:', error.message)
    return []
  }
  const now = new Date()
  return (data as EventRow[]).filter(row => isPublicEvent(row, now)).map(toEvent)
}

export async function getEventById(id: string): Promise<CommunityEvent | null> {
  const supabase = getSupabase()
  if (!supabase) return mockEvents.find((e) => e.id === id) ?? null

  const { data, error } = await supabase.from('events').select('*').eq('id', id).in('masjid_id', allowedMasjids).maybeSingle()
  if (error) console.error('[events] Supabase read failed:', error.message)
  const row = data as EventRow | null
  return row && isPublicEvent(row, new Date()) ? toEvent(row) : null
}

export { formatEventDate } from '@/lib/services/event-format'
