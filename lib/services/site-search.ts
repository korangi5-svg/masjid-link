import { eventsEnabled } from '@/lib/features'
import { contentCatalog, scholars } from '@/lib/recommendations'
import { getEvents, formatEventDate } from '@/lib/services/events'

const pages = [
  { title: 'This Weekend Near Me', href: '/this-weekend', description: 'Find upcoming Friday through Sunday Toronto masjid events, classes, and family programs.' },
  { title: 'Friday Prayer Times', href: '/visit-planner', description: 'Compare Toronto Jummah and Jumuah schedules, parking, entrances, and directions.' },
  { title: 'My Masjid Week', href: '/my-masjid-week', description: 'See saved events, favourite masjids, and Friday prayer options.' },
  { title: 'Weekly Islamic Quiz and Certificate', href: '/weekly-quiz', description: 'Take the daily and weekly quizzes, then print or save your certificate.' },
  { title: 'Islamic Websites', href: '/islamic-websites', description: 'Find links to Quran, hadith, Islamic courses, and the Farewell Sermon.' },
  { title: 'Quran Radio', href: '/quran-radio', description: 'Listen to Quran recitations.' },
  { title: 'Local Services', href: '/local-services', description: 'Browse Muslim community services.' },
  { title: 'Hijri and Gregorian Calendar', href: '/calendar', description: 'View Islamic and English calendar dates for your location and time zone.' },
  { title: 'Find a Masjid', href: '/masjids', description: 'Find mosques, prayer times, and Jumuah by city or postal code.' },
  { title: 'Community Discussions', href: '/discussions', description: 'Join the discussion, share a post, and read community replies.' },
  { title: 'Find Your Community', href: '/community', description: 'Find community groups by city, language, age bracket, or learning goals.' },
  { title: 'Learning Library', href: '/learn', description: 'Browse Islamic lectures, articles, courses, and podcasts.' },
  { title: 'Daily Learning', href: '/daily-learning', description: 'Read a daily Quran verse, hadith, dua, and reflection.' },
  { title: 'New Muslim Learning Path', href: '/learning-path', description: 'Learn about Shahadah, prayer, wudu, and Quran basics.' },
  { title: 'Questions and Answers', href: '/questions', description: 'Find answers about faith, prayer, purification, and community.' },
  { title: 'Resources', href: '/resources', description: 'Explore the Quran, hadith, articles, and educational resources.' },
  { title: 'Scholars', href: '/scholars', description: 'Find and follow scholars.' },
  { title: 'Events', href: '/events', description: 'Browse community events and classes.' },
  { title: 'About Masjid Link', href: '/about', description: 'Learn about Connect to Masjid and its community.' },
  { title: 'Contact', href: '/contact', description: 'Contact Masjid Link with a question, suggestion, or request.' },
].filter(page => eventsEnabled || page.href !== '/events')

const entries = [
  ...pages.map(page => ({ ...page, kind: 'Page', keywords: '' })),
  ...contentCatalog.map(item => ({ ...item, keywords: [item.publisher, ...item.interests].join(' ') })),
  ...scholars.map(scholar => ({ title: scholar.name, description: scholar.description, href: '/scholars', kind: 'Scholar', keywords: '' })),
]

function normalize(text: string) {
  return text.toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '').replace(/[’']/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
}

export async function searchSite(query: string, limit = 20, conversational = false) {
  const stopwords = /^(?:a|an|and|are|can|could|do|for|how|i|in|is|it|me|my|of|on|please|the|to|want|what|where|which|you|tell|show|find|open|get|about|go|website|site|look|looking|happening|whats|s)$/
  const words = normalize(query).split(' ').filter(Boolean)
  const terms = [...new Set(conversational ? words.filter(word => !stopwords.test(word)) : words)]
  if (!terms.length) return []
  const events = eventsEnabled ? await getEvents() : []
  const candidates = [
    ...entries,
    ...events.map(event => ({ title: event.title, href: '/events/' + encodeURIComponent(event.id),
      description: formatEventDate(event.date) + ' · ' + event.startTime + ' · ' + event.location,
      kind: 'Event', keywords: event.category + ' ' + event.description })),
  ]
  return candidates.flatMap(entry => {
    const title = normalize(entry.title)
    const searchable = normalize([entry.title, entry.description, entry.kind, entry.keywords].join(' '))
    const matches = terms.filter(term => searchable.includes(term)).length
    if (!matches || matches !== terms.length) return []
    const score = terms.filter(term => title.includes(term)).length * 3 + (title.includes(terms.join(' ')) ? 4 : 0)
    return [{ entry, score }]
  }).sort((a, b) => b.score - a.score).slice(0, limit)
}
