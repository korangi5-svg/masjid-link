import type { Metadata } from 'next'
import Link from 'next/link'
import { SaveWeekItem } from '@/components/masjids/saved-item'
import { getEvents, formatEventDate } from '@/lib/services/events'
import { inputClass, primaryButton, secondaryButton } from '@/lib/site'
import { visits, matchesVisit } from './visits'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Toronto Jumu’ah Times and Masjid Visit Guide',
  description: 'Find Friday prayer times, directions, parking information and upcoming events at five Toronto masjids.',
  alternates: { canonical: 'https://masjid-link.vercel.app/visit-planner' },
}

type Props = { searchParams: Promise<{ q?: string | string[]; after?: string | string[] }> }
const timeFilters = [{ value: '', label: 'Any time' }, { value: '780', label: '1 p.m. or later' }, { value: '810', label: '1:30 p.m. or later' }, { value: '840', label: '2 p.m. or later' }]
const clock = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto', year: 'numeric', month: '2-digit', day: '2-digit' })

export default async function VisitPlanner({ searchParams }: Props) {
  const params = await searchParams
  const query = typeof params.q === 'string' ? params.q.trim().slice(0, 100) : ''
  const after = timeFilters.find(option => option.value === params.after)?.value ?? ''
  const time = Number(after)
  const matching = visits.filter(visit => matchesVisit(query, visit) && (!after || visit.sessions.some(session => session.minutes >= time)))
  const now = new Date()
  const parts = Object.fromEntries(clock.formatToParts(now).map(part => [part.type, part.value]))
  const today = [parts.year, parts.month, parts.day].join('-')
  const end = new Date(today + 'T12:00:00Z')
  end.setUTCDate(end.getUTCDate() + 6)
  const weekEnd = end.toISOString().slice(0, 10)
  const ids = new Set(matching.map(visit => visit.id))
  const events = (await getEvents()).filter(event => ids.has(event.masjidId) && event.date >= today && event.date <= weekEnd)

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <header className="rounded-3xl bg-navy px-6 py-9 text-white sm:px-10">
        <h1 className="max-w-3xl text-3xl font-extrabold tracking-tight sm:text-5xl">Toronto Jumu’ah Times and Masjid Visit Guide</h1>
        <p className="mt-4 max-w-2xl text-white/90">Compare Friday prayer times and plan a visit to five Toronto masjids. Times are local and can change. Check the official schedule before heading out.</p>
      </header>
      <form action="/visit-planner" className="mt-6 flex flex-wrap items-end gap-4 rounded-2xl border border-border bg-surface p-5" role="search">
        <label className="min-w-48 flex-1 text-sm font-semibold">Masjid, neighbourhood or postal code
          <input name="q" defaultValue={query} maxLength={100} placeholder="e.g. Scarborough or M2J" className={inputClass + ' mt-2'} />
        </label>
        <label className="min-w-48 text-sm font-semibold">Friday prayer time
          <select name="after" defaultValue={after} className={inputClass + ' mt-2'}>
            {timeFilters.map(option => <option value={option.value} key={option.label}>{option.label}</option>)}
          </select>
        </label>
        <button className={primaryButton}>Find masjids</button>
        {(query || after) && <Link href="/visit-planner" className={secondaryButton}>Clear filters</Link>}
      </form>
      <section aria-labelledby="visit-results" className="mt-9">
        <h2 id="visit-results" className="text-2xl font-bold text-navy">Friday prayer and visit details</h2>
        <p className="mt-2 text-sm text-muted-foreground">Time filters use the khutbah start when the masjid publishes it. Postal-code search matches the first three characters of each listing’s postal code.</p>
        {!matching.length && <p className="mt-5 rounded-xl border border-border p-5">No matches among the five masjids. Try a nearby neighbourhood or browse the <Link href="/masjids" className="underline">masjid directory</Link>.</p>}
        <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {matching.map(visit => (
            <article key={visit.id} className="flex flex-col rounded-2xl border border-border bg-white p-5">
              <h3 className="text-lg font-bold text-navy">{visit.name}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{visit.address}</p>
              <ul className="mt-4 flex flex-wrap gap-2" aria-label="Friday times">
                {visit.sessions.length ? visit.sessions.map(session => <li key={session.minutes} className="rounded-full bg-surface px-3 py-2 text-sm font-semibold text-navy">{session.label}</li>) : <li className="text-sm font-semibold">Check with the masjid for Friday times.</li>}
              </ul>
              <dl className="my-4 space-y-2 text-sm">
                <div><dt className="inline font-semibold">Entrance and parking </dt><dd className="inline">{visit.parking ?? 'Check with the masjid.'}</dd></div>
                <div><dt className="inline font-semibold">Wheelchair access and women’s prayer space </dt><dd className="inline">Check with the masjid.</dd></div>
              </dl>
              <div className="mt-auto flex flex-wrap gap-x-4 gap-y-2 text-sm font-semibold text-navy">
                <a className="underline" href={visit.source}>Official information</a>
                <a className="underline" href={'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(visit.address)}>Directions</a>
                <a className="underline" href={'https://www.google.com/maps/dir/?api=1&travelmode=transit&destination=' + encodeURIComponent(visit.address)}>Transit</a>
              </div>
              <div className="mt-3"><SaveWeekItem kind="masjids" id={visit.id} label={visit.name} /></div>
              <p className="mt-3 text-xs text-muted-foreground">Source checked December 7, 2026</p>
            </article>
          ))}
        </div>
      </section>
      <section aria-labelledby="weekly-events" className="mt-10">
        <h2 id="weekly-events" className="text-2xl font-bold text-navy">Events in the next seven days</h2>
        {events.length ? <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {events.map(event => <li className="rounded-xl border border-border p-4" key={event.id}><Link className="font-semibold text-navy underline" href={'/events/' + encodeURIComponent(event.id)}>{event.title}</Link><p className="mt-1 text-sm text-muted-foreground">{formatEventDate(event.date)} · {event.startTime} · {event.location}</p></li>)}
        </ul> : <p className="mt-3 text-muted-foreground">No upcoming events match this search.</p>}
        <Link className={secondaryButton + ' mt-4'} href="/events">See all events</Link>
      </section>
    </div>
  )
}
