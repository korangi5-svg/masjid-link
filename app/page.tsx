import type { Metadata } from 'next'
import { Hero } from '@/components/home/hero'
import { FeatureGrid } from '@/components/home/feature-grid'
import { QuranQuote } from '@/components/home/quran-quote'
import { YourArea } from '@/components/home/your-area'
import Link from 'next/link'
import { focusRing, homePillSize } from '@/lib/site'

const homeActionRow = 'mx-auto grid max-w-7xl items-center gap-4 px-4 py-6 md:grid-cols-[minmax(0,1fr)_22.25rem] sm:px-6 lg:px-8'
const homeActionButtonBase = `${homePillSize} justify-self-start rounded-full px-3 text-center text-lg leading-tight font-bold text-white shadow-md transition-colors sm:text-xl ${focusRing}`
const homeActionButton = homeActionButtonBase + ' bg-navy hover:bg-brand-blue'
const lessonButton = homeActionButtonBase + ' bg-navy-deep hover:bg-navy'

export const metadata: Metadata = {
  title: { absolute: 'Connect to Masjid | Find Local Mosques & Prayer Times' },
  description: 'Find local masjids, check prayer times, and explore community events and Islamic resources with Connect to Masjid.',
  verification: { google: 'S9wXXFIoJ5wlUMcHVf6HCru6G6DNGKkCc7Vt0NlCOjw' },
  alternates: { canonical: 'https://masjid-link.vercel.app/' },
}

export default function HomePage() {
  return (
    <>
      <Hero />
      <YourArea />
      <section className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-6 rounded-[2rem] bg-linear-to-br from-[#09253d] via-[#103851] to-[#0c6659] px-6 py-8 text-white shadow-lg sm:px-10">
          <div><h2 className="text-3xl font-bold tracking-tight sm:text-4xl">This Weekend Near Me</h2>
          <p className="mt-2 text-white/90">Explore upcoming classes and community events at five Toronto masjids.</p></div>
          <Link href="/this-weekend" className={`rounded-full bg-[#f2d8a7] px-6 py-3 text-sm font-bold text-[#09253d] hover:bg-white ${focusRing}`}>Explore this weekend</Link>
        </div>
      </section>
      <section className={homeActionRow}>
        <div>
          <h2 className="text-2xl font-bold text-navy">Plan a Toronto masjid visit</h2>
          <p className="mt-1 text-muted-foreground">Compare Jumu’ah times, check parking, and see what’s on this week.</p>
        </div>
        <Link href="/visit-planner" className={homeActionButton}>Find Friday Prayer Times</Link>
      </section>
      <section className={homeActionRow}>
        <div>
          <h2 className={`${homePillSize} rounded-full bg-navy px-3 text-center text-lg font-bold leading-tight text-white sm:text-2xl`}>Connect to Masjid Assistant</h2>
          <p className="mt-1 text-muted-foreground">Find prayer times, get around the site, or look up an Islamic question.</p>
        </div>
        {/* Load a new document so the assistant’s microphone policy takes effect. */}
        <a href="/assistant" className={homeActionButton}>
          Open Assistant
        </a>
      </section>
      <section className={homeActionRow}>
        <div><h2 className="text-2xl font-bold text-navy">My Masjid Week</h2><p className="mt-1 text-muted-foreground">Keep your favourite masjids, Friday prayer options, and saved events together.</p></div>
        <Link href="/my-masjid-week" className={homeActionButton}>Open My Masjid Week</Link>
      </section>
      <FeatureGrid />
      <section className={homeActionRow + ' rounded-3xl bg-surface'}>
        <div><p className="text-sm font-semibold uppercase tracking-wider text-teal-dark">Five minutes for your faith</p><h2 className="mt-3 text-3xl font-bold text-navy">Your daily moment of learning</h2><p className="my-4 max-w-xl text-muted-foreground">A Quran verse, authentic hadith, dua, reflection, and one small action. A fresh practice each day.</p></div>
        <Link href="/daily-learning" className={lessonButton}>Read today’s lesson</Link>
      </section>
      <QuranQuote />
    </>
  )
}
