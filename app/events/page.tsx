import type { Metadata } from 'next'
import { PageHeader } from '@/components/site/page-header'
import { EventList } from '@/components/events/event-list'
import { getEvents } from '@/lib/services/events'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Upcoming Events',
  description: 'Prayers, classes, youth nights, and community events at masjids near you.',
}

export default async function EventsPage() {
  const events = await getEvents()
  return (
    <>
      <PageHeader
        eyebrow="Community Calendar"
        title="Upcoming events"
        description="Stay informed about prayers, classes, and gatherings happening across local masjids."
      />
      <EventList events={events} />
      <section aria-labelledby="ist-events" className="mx-auto w-full max-w-7xl px-4 pb-10 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-border bg-white p-5">
          <h2 id="ist-events" className="text-xl font-bold text-navy">Islamic Society of Toronto</h2>
          <p className="mt-2 text-muted-foreground">Check the latest event announcements and recurring programs at Masjid Darus Salaam in Thorncliffe Park.</p>
          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
            <a className="font-semibold text-teal-dark underline" href="https://www.islamicsocietyoftoronto.com/">Official announcements</a>
            <a className="font-semibold text-teal-dark underline" href="https://www.islamicsocietyoftoronto.com/services/">Classes and recurring programs</a>
          </div>
        </div>
      </section>
    </>
  )
}
