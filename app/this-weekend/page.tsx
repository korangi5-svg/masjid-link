import type { Metadata } from 'next'
import Link from 'next/link'
import { CalendarDays, MapPin, ArrowRight } from 'lucide-react'
import { getEvents, formatEventDate } from '@/lib/services/events'
import { inputClass, primaryButton, secondaryButton } from '@/lib/site'
import { visits, matchesVisit } from '../visit-planner/visits'

const canonical = 'https://masjid-link.vercel.app/this-weekend'
export const dynamic = 'force-dynamic'
export const metadata: Metadata = {
  title: 'Toronto Masjid Events This Weekend',
  description: 'Find Friday through Sunday events at Toronto masjids. Filter by neighbourhood, day, and event type.',
  alternates: { canonical },
}
const dateFormatter = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto', year: 'numeric', month: '2-digit', day: '2-digit' })
const dayLabels = ['Friday', 'Saturday', 'Sunday']
const categories = ['Prayer', 'Education', 'Youth', 'Family', 'Community']
type Params = { q?: string; day?: string; category?: string; week?: string }

function weekendDates(now: Date, weeks: number) {
  const parts = Object.fromEntries(dateFormatter.formatToParts(now).map(part => [part.type, part.value]))
  const today = new Date(Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day)))
  const weekday = today.getUTCDay()
  const daysToFriday = weekday === 0 ? -2 : 5 - weekday
  return dayLabels.map((_, index) => {
    const date = new Date(today)
    date.setUTCDate(today.getUTCDate() + daysToFriday + weeks * 7 + index)
    return date.toISOString().slice(0, 10)
  })
}

export default async function WeekendPage({ searchParams }: { searchParams: Promise<Params> }) {
  const filters = await searchParams
  const query = typeof filters.q === 'string' ? filters.q.trim().slice(0, 100) : ''
  const day = dayLabels.find(value => value === filters.day) ?? ''
  const category = categories.find(value => value === filters.category) ?? ''
  const week = filters.week === '1' ? 1 : 0
  const dates = weekendDates(new Date(), week)
  const selectedDates = day ? [dates[dayLabels.indexOf(day)]] : dates
  const masjids = new Map(visits.map(visit => [visit.id, visit]))
  const events = (await getEvents()).filter(event => {
    const visit = masjids.get(event.masjidId)
    return visit && selectedDates.includes(event.date) && (!category || event.category === category) &&
      (matchesVisit(query, visit) || (query !== '' && event.location.toLowerCase().includes(query.toLowerCase())))
  })
  const label = formatEventDate(dates[0], { weekday: undefined, year: undefined }) + ' – ' +
    formatEventDate(dates[2], { weekday: undefined })

  return (
    <div className="mx-auto max-w-7xl px-4 py-9 sm:px-6 lg:px-8">
      <header className="overflow-hidden rounded-[2rem] bg-linear-to-br from-[#09253d] via-[#103851] to-[#0c6659] px-6 py-12 text-white shadow-xl sm:px-12 sm:py-16">
        <p className="flex items-center gap-2 text-sm font-semibold text-[#f2d8a7]"><CalendarDays className="size-5" aria-hidden="true" />{label}</p>
        <h1 className="mt-4 max-w-3xl text-4xl font-extrabold tracking-tight sm:text-6xl">Toronto Masjid Events This Weekend</h1>
        <p className="mt-4 max-w-2xl text-base text-white/90 sm:text-lg">Find Friday prayers, classes, and community gatherings from five Toronto masjids.</p>
      </header>

      <form action="/this-weekend" role="search" className="my-8 grid gap-4 rounded-2xl border border-border bg-surface p-5 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr_auto] lg:items-end">
        <label className="text-sm font-semibold">Neighbourhood or postal code<input className={inputClass + ' mt-2'} name="q" maxLength={100} defaultValue={query} placeholder="e.g. North York or M2J" /></label>
        <label className="text-sm font-semibold">Weekend<select className={inputClass + ' mt-2'} name="week" defaultValue={week}><option value="0">This weekend</option><option value="1">Next weekend</option></select></label>
        <label className="text-sm font-semibold">Day<select className={inputClass + ' mt-2'} name="day" defaultValue={day}><option value="">All days</option>{dayLabels.map(value => <option key={value}>{value}</option>)}</select></label>
        <label className="text-sm font-semibold">Event type<select className={inputClass + ' mt-2'} name="category" defaultValue={category}><option value="">All types</option>{categories.map(value => <option key={value}>{value}</option>)}</select></label>
        <button className={primaryButton}>Find events</button>
      </form>

      <section aria-labelledby="weekend-results">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 id="weekend-results" className="text-2xl font-bold text-navy">{events.length} {events.length === 1 ? 'event' : 'events'} found</h2>
          {(query || day || category || week > 0) && <Link href="/this-weekend" className="font-semibold text-navy underline">Clear filters</Link>}
        </div>
        {!events.length && <div className="rounded-2xl border border-dashed border-border bg-white p-6"><p>No upcoming events match these filters.</p><Link href="/events" className={secondaryButton + ' mt-4'}>See all upcoming events</Link></div>}
        <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {events.map(event => <li key={event.id} className="flex flex-col rounded-2xl border border-border bg-white p-6 shadow-sm">
            <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-teal-dark"><CalendarDays className="size-4" aria-hidden="true" />{formatEventDate(event.date, { year: undefined })} · {event.startTime}–{event.endTime}</p>
            <h3 className="mt-3 text-xl font-bold text-navy">{event.title}</h3>
            <p className="mt-2 flex gap-2 text-sm text-muted-foreground"><MapPin className="mt-0.5 size-4 shrink-0" aria-hidden="true" />{event.location}</p>
            <p className="mb-4 mt-3 text-sm leading-relaxed">{event.description}</p>
            <div className="mt-auto flex flex-wrap gap-3 text-sm font-semibold text-navy">
              <Link className="inline-flex items-center gap-1 underline" href={'/events/' + encodeURIComponent(event.id)}>Event details <ArrowRight className="size-4" aria-hidden="true" /></Link>
              {event.sourceUrl?.startsWith('https://') && <a className="underline" href={event.sourceUrl}>Official source</a>}
            </div>
          </li>)}
        </ul>
      </section>
    </div>
  )
}
