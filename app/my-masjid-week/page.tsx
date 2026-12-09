import type { Metadata } from 'next'
import { getEvents, formatEventDate } from '@/lib/services/events'
import { visits } from '../visit-planner/visits'
import { WeekDashboard } from './week-dashboard'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'My Masjid Week', description: 'Keep your favourite Toronto masjids, Friday prayer options and saved events in one place.' }

export default async function MyMasjidWeek() {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Toronto', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date()).map(part => [part.type, part.value]))
  const today = [parts.year, parts.month, parts.day].join('-')
  const end = new Date(today + 'T12:00:00Z')
  end.setUTCDate(end.getUTCDate() + 6)
  const weekEnd = end.toISOString().slice(0, 10)
  const events = (await getEvents()).map(event => ({
    id: event.id, masjidId: event.masjidId, title: event.title, date: event.date,
    dateLabel: formatEventDate(event.date), time: event.startTime, location: event.location,
  }))
  return <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
    <header className="rounded-[2rem] bg-linear-to-br from-[#09253d] via-[#103851] to-[#0c6659] p-8 text-white sm:p-12">
      <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">My Masjid Week</h1>
      <p className="mt-3 text-lg text-white/90">Your favourite masjids, Friday prayer options, and events worth making time for.</p>
    </header>
    <WeekDashboard visits={visits} events={events} weekEnd={weekEnd} />
  </div>
}
