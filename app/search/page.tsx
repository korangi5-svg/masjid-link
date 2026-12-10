import type { Metadata } from 'next'
import Link from 'next/link'
import { Search } from 'lucide-react'
import { searchSite } from '@/lib/services/site-search'
import { inputClass, primaryButton, secondaryButton } from '@/lib/site'

export const metadata: Metadata = {
  title: 'Search',
  description: 'Find pages and learning resources on Masjid Link.',
  robots: { index: false, follow: true },
}

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const { q } = await searchParams
  const query = typeof q === 'string' ? q.slice(0, 100).trim() : ''
  const results = await searchSite(query)

  return <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
    <h1 className="text-4xl font-bold text-navy">Search Masjid Link</h1>
    <p className="mt-3 text-muted-foreground">Find site pages, scholars, and learning resources.</p>
    <form role="search" action="/search" method="get" className="mt-7">
      <label htmlFor="site-search" className="mb-2 block font-semibold">Search the website</label>
      <div className="flex flex-wrap gap-3 sm:flex-nowrap">
        <input id="site-search" name="q" type="search" defaultValue={query} maxLength={100} required placeholder="Try community discussions or Quran" className={inputClass} />
        <button type="submit" className={primaryButton}><Search className="size-4" aria-hidden="true" />Search</button>
      </div>
    </form>
    <section aria-label="Search results" className="mt-8">
      {query ? <>
        <h2 className="text-2xl font-bold text-navy">Results for “{query}”</h2>
        {results.length ? <ul className="mt-4 space-y-3">{results.map(({ entry }) =>
          <li key={entry.title + entry.href} className="rounded-xl border border-border p-5">
            <span className="text-sm font-semibold capitalize text-teal-dark">{entry.kind}</span>
            <h3 className="mt-1 font-semibold"><Link href={entry.href} className="text-navy underline decoration-teal underline-offset-4">{entry.title}</Link></h3>
            <p className="mt-2 text-muted-foreground">{entry.description}</p>
          </li>
        )}</ul> : <p className="mt-4">No results found. Try a shorter search, or use the masjid directory to search by location.</p>}
        <Link href="/masjids" className={`${secondaryButton} mt-6`}>Find a masjid by location</Link>
      </> : <>
        <h2 className="text-2xl font-bold text-navy">Quick links</h2>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link href="/discussions" className={secondaryButton}>Community Discussions</Link>
          <Link href="/community" className={secondaryButton}>Community Groups</Link>
          <Link href="/masjids" className={secondaryButton}>Find a Masjid</Link>
          <Link href="/learn" className={secondaryButton}>Learning Library</Link>
        </div>
      </>}
    </section>
  </div>
}
