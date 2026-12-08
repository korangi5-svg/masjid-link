import type { MetadataRoute } from 'next'
import { getEvents } from '@/lib/services/events'

export const dynamic = 'force-dynamic'
const site = 'https://masjid-link.vercel.app'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const events = await getEvents()
  return [
    { url: site + '/' }, { url: site + '/visit-planner' }, { url: site + '/events' }, { url: site + '/this-weekend' },
    ...events.map(event => ({ url: site + '/events/' + encodeURIComponent(event.id) })),
  ]
}
