'use client'

import Link from 'next/link'
import { SaveWeekItem, useSavedWeek } from '@/components/masjids/saved-item'
import { primaryButton } from '@/lib/site'

type Visit = { id: string; name: string; address: string; postalCode: string; source: string; sessions: { label: string }[] }
type Event = { id: string; masjidId: string; title: string; date: string; dateLabel: string; time: string; location: string }

function EventsList({ events }: { events: Event[] }) {
  return <ul className="mt-4 grid gap-3 sm:grid-cols-2">
    {events.map(event => <li key={event.id} className="rounded-2xl border border-border bg-white p-4">
      <Link href={'/events/' + encodeURIComponent(event.id)} className="font-bold text-navy underline">{event.title}</Link>
      <p className="mt-1 text-sm text-muted-foreground">{event.dateLabel} · {event.time}</p>
      <p className="mt-1 text-sm">{event.location}</p>
      <div className="mt-3"><SaveWeekItem kind="events" id={event.id} label={event.title} /></div>
    </li>)}
  </ul>
}

export function WeekDashboard({ visits, events, weekEnd }: { visits: Visit[]; events: Event[]; weekEnd: string }) {
  const saved = useSavedWeek()
  const favourite = visits.filter(visit => saved.masjids.includes(visit.id))
  const week = events.filter(event => event.date <= weekEnd && saved.masjids.includes(event.masjidId))
  const bookmarks = events.filter(event => saved.events.includes(event.id))
  return <>
    <p className="mt-4 text-sm text-muted-foreground">Saved here on this browser. No sign-in needed.</p>
    <div className="mt-4"><Link href="/visit-planner" className={primaryButton}>Plan my Friday</Link></div>
    <section aria-labelledby="my-masjids" className="mt-8">
      <h2 id="my-masjids" className="text-2xl font-bold text-navy">Favourite masjids</h2>
      {favourite.length === 0 && <p className="mt-2 text-muted-foreground">Pick a masjid below to see its Friday options and upcoming events here.</p>}
      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
        {favourite.map(visit => <li key={visit.id} className="rounded-2xl border border-border bg-white p-4">
          <h3 className="font-bold text-navy">{visit.name}</h3>
          <p className="mt-1 text-sm">{visit.address}</p>
          <p className="mt-2 text-sm">{visit.sessions.length ? visit.sessions.map(session => session.label).join(' · ') : 'Check with the masjid for Friday times.'}</p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <Link href={'/visit-planner?q=' + encodeURIComponent(visit.postalCode)} className="font-semibold text-navy underline">Friday visit details</Link>
            <a href={visit.source} className="font-semibold text-navy underline">Official schedule</a>
            <SaveWeekItem kind="masjids" id={visit.id} label={visit.name} />
          </div>
        </li>)}
      </ul>
      {favourite.length < visits.length && <details className="mt-4 rounded-2xl border border-border p-4" open={favourite.length === 0}>
        <summary className="cursor-pointer font-bold text-navy">Choose masjids</summary>
        <ul className="mt-3 space-y-2">{visits.filter(visit => !saved.masjids.includes(visit.id)).map(visit =>
          <li key={visit.id} className="flex flex-wrap items-center justify-between gap-2"><span>{visit.name}</span><SaveWeekItem kind="masjids" id={visit.id} label={visit.name} /></li>)}</ul>
      </details>}
    </section>
    <section aria-labelledby="week-events" className="mt-8">
      <h2 id="week-events" className="text-2xl font-bold text-navy">Next seven days at your masjids</h2>
      {week.length ? <EventsList events={week} /> : <p className="mt-2 text-muted-foreground">No upcoming events at your saved masjids in the next seven days.</p>}
    </section>
    <section aria-labelledby="saved-events" className="mt-8">
      <h2 id="saved-events" className="text-2xl font-bold text-navy">Saved upcoming events</h2>
      {bookmarks.length ? <EventsList events={bookmarks} /> : <p className="mt-2 text-muted-foreground">Save an event to find it here. <Link className="underline" href="/events">Browse events</Link></p>}
    </section>
  </>
}
