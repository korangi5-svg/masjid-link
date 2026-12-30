import type { Metadata } from 'next'
import Link from 'next/link'
import { PageHeader } from '@/components/site/page-header'

export const metadata: Metadata = { title: 'Terms of Service' }

export default function PolicyPage() {
  return (
    <>
      <PageHeader eyebrow="Site information" title="Terms of Service" description="Connect to Masjid" />
      <div className="mx-auto max-w-3xl space-y-8 px-4 py-12 sm:px-6">
        <section>
          <h2 className="text-xl font-semibold text-navy">Using Connect to Masjid</h2>
          <p className="mt-2 leading-relaxed">Connect to Masjid provides a mosque directory, prayer-time information, events, and learning resources. Use the site lawfully and respect the privacy and safety of other people.</p>
        </section>
        <section>
          <h2 className="text-xl font-semibold text-navy">Accounts</h2>
          <p className="mt-2 leading-relaxed">Keep your sign-in credentials secure. If you suspect someone else has accessed your account, contact the site team.</p>
        </section>
        <section>
          <h2 className="text-xl font-semibold text-navy">Listings and schedules</h2>
          <p className="mt-2 leading-relaxed">Prayer times, events, accessibility information, and venue details can change. Check with the mosque or organizer before travelling or making plans. External sources and event organizers are responsible for their own services.</p>
        </section>
        <section>
          <h2 className="text-xl font-semibold text-navy">Availability and changes</h2>
          <p className="mt-2 leading-relaxed">Site features and listings may change or be unavailable. The current version of these terms will be posted on this page.</p>
        </section>
        <section>
          <h2 className="text-xl font-semibold text-navy">Contact</h2>
          <p className="mt-2 leading-relaxed">Use the contact page for questions about these terms or to report incorrect information.</p>
        </section>
        <Link className="font-semibold text-teal-dark underline" href="/contact">Contact Connect to Masjid</Link>
      </div>
    </>
  )
}
