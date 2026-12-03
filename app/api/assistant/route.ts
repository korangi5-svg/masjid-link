import { NextResponse } from 'next/server'
import { curatedFallback, findCuratedAnswer } from '@/lib/assistant-curated'
import { clarifyLanguage, isLanguage, scriptLanguage, unavailable } from '@/lib/assistant-language'
import { generateAnswer, interpret, localize, type AssistantContext } from '@/lib/services/assistant-ai'
import { allowAssistantRequest } from '@/lib/services/assistant-limit'
import { getSupabaseAdmin } from '@/lib/supabase-admin'
import { normalizeQuestion, routeQuestion } from '@/lib/questions'
import { getQuestionCatalog } from '@/lib/services/question-catalog'
import { geocodeLocation } from '@/lib/services/geocoding'
import { searchMasjidsNearby } from '@/lib/services/masjids'
import { getPrayerTimes } from '@/lib/services/prayer-times'
import { getEvents } from '@/lib/services/events'
import { getOfficialMasjidDetails } from '@/lib/services/masjid-operations'
import { dateInZone } from '@/lib/services/masjid-operations-input'
import { navLinks } from '@/lib/site'

type Link = { label: string; href: string }
const pages = [
  ...navLinks.filter(page => page.href !== '/'),
  { label: 'Learning Library', href: '/learn' },
  { label: 'New Muslim Path', href: '/learning-path' },
  { label: 'Questions & Answers', href: '/questions' },
  { label: 'Community Groups', href: '/community' },
  { label: 'Community Discussions', href: '/discussions' },
  { label: 'Scholars', href: '/scholars' },
]
const reviewLink = { label: 'Open Questions & Answers', href: '/questions' }

function reply(message: string, links: Link[] = [], details: string[] = []) {
  return { message, links, details }
}

const prayerTimeQuestion = /^(?:(?:(?:what time|when) (?:is|are) (?:the )?|(?:show me|find) (?:the )?)?(fajr|dhuhr|zuhr|asr|maghrib|isha)(?: (?:prayer|time))?|(?:(?:what are|show me|find) (?:the )?)?prayer times)(?: today)?$/i
const namedPrayerTimeQuestion = /^what(?:['’]s| (?:is|are)) (?:the )?(fajr|dhuhr|zuhr|asr|maghrib|isha)(?: prayer)? times?(?: today)?$/i
const locationInQuestion = /\s+(?:in|near|for)\s+(.+)$/i

function readPrayerTimeQuestion(question: string) {
  const cleaned = question.trim().replace(/[?!.]+$/, '')
  const location = locationInQuestion.exec(cleaned)
  const subject = (location ? cleaned.slice(0, location.index) : cleaned).replace(/\s+/g, ' ')
  const prayer = prayerTimeQuestion.exec(subject) ?? namedPrayerTimeQuestion.exec(subject)
  if (!prayer || (!location && !/\s/.test(subject))) return null

  const place = location?.[1].replace(/\s+today$/i, '').trim()
  const name = prayer[1]?.toLowerCase().replace(/^zuhr$/, 'dhuhr')
  return { place, name }
}

async function answerQuestion(question: string, generate?: () => Promise<string>) {
  const prayerTime = readPrayerTimeQuestion(question)
  if (prayerTime) {
    if (!prayerTime.place || prayerTime.place.length > 100) {
      return reply('Enter a city or postal code to look up local prayer times.', [
        { label: 'Open the masjid map and prayer times', href: '/masjids' },
      ])
    }
    return localResults(prayerTime.place, prayerTime.name)
  }

  const prayerSchedule = /\b(jumu[’']?ah|jummah|friday prayer|iqamah|iqama)\b/i.exec(question)
  if (prayerSchedule && /\b(time|schedule|when|at|near|in)\b/i.test(question)) {
    const location = locationInQuestion.exec(question.replace(/[?!]+$/, ''))?.[1]
      ?? /\s+at\s+(.+)$/i.exec(question.replace(/[?!]+$/, ''))?.[1]
    if (!location || location.length > 100) return reply('Which masjid or city should I check?', [{ label: 'Find a masjid', href: '/masjids' }])
    const point = await geocodeLocation(location)
    if (!point) return reply('I couldn’t find that location. What city or postal code is it in?', [{ label: 'Find a masjid', href: '/masjids' }])
    const { masjids } = await searchMasjidsNearby({ lat: point.lat, lng: point.lng })
    const isIqamah = /iqama/i.test(prayerSchedule[0])
    const schedules = await Promise.all(masjids.slice(0, 5).map(async masjid => {
      const official = await getOfficialMasjidDetails(masjid.id)
      const time = isIqamah ? official?.iqamah : official?.jummah
      return time && official ? { name: masjid.name, time, url: official.source_url, checked: official.verified_at.slice(0, 10) } : null
    }))
    const verified = schedules.filter(item => item !== null)
    if (!verified.length) return reply('I couldn’t find an official schedule near ' + point.label + '. Open a masjid listing for its contact details.', [{ label: 'Nearby masjids', href: '/masjids?q=' + encodeURIComponent(location) }])
    return reply('Here are the official ' + (isIqamah ? 'iqamah' : 'Jumu’ah') + ' times I found near ' + point.label + '.',
      verified.map(item => ({ label: item.name + ' official source', href: item.url })),
      verified.map(item => item.name + ' · ' + item.time + ' · checked ' + item.checked))
  }

  if (/\b(events?|classes|programs|activities)\b/i.test(question) && /\b(upcoming|weekend|today|tomorrow|show|what|any|find|next|schedule)\b/i.test(question)) {
    const location = locationInQuestion.exec(question.replace(/[?!]+$/, ''))?.[1]
      .replace(/\s+(?:this weekend|today|tomorrow|this week)$/i, '')
    const point = location ? await geocodeLocation(location) : null
    const [events, nearby] = await Promise.all([
      getEvents(),
      point ? searchMasjidsNearby({ lat: point.lat, lng: point.lng }) : null,
    ])
    if (location && !point) return reply('I couldn’t find that area. Could you give me the city or postal code?', [{ label: 'Browse upcoming events', href: '/events' }])
    const nearbyIds = nearby ? new Set(nearby.masjids.map(masjid => masjid.id)) : null
    const now = new Date()
    const today = dateInZone(now, 'America/Toronto')
    const day = new Date(today + 'T00:00:00Z')
    const offset = (days: number) => new Date(+day + days * 86400000).toISOString().slice(0, 10)
    const saturday = (6 - day.getUTCDay() + 7) % 7
    const start = /\btomorrow\b/i.test(question) ? offset(1)
      : /\bweekend\b/i.test(question) && day.getUTCDay() !== 0 ? offset(saturday) : today
    const end = /\b(?:today|tomorrow)\b/i.test(question) ? start
      : /\bweekend\b/i.test(question) ? (day.getUTCDay() === 0 ? today : offset(saturday + 1)) : '9999-12-31'
    const category = /\b(youth|family|education|prayer)\b/i.exec(question)?.[1].toLowerCase()
    const matching = events.filter(event => event.date >= start && event.date <= end &&
      (!category || event.category.toLowerCase() === category) &&
      (!nearbyIds || nearbyIds.has(event.masjidId))).slice(0, 5)
    if (!matching.length) return reply('I couldn’t find any events listed for that search. You can check the calendar for other dates.', [{ label: 'Open the calendar', href: '/calendar' }])
    return reply('Here’s what I found on Masjid Link.', matching.map(event => ({ label: event.title, href: '/events/' + encodeURIComponent(event.id) })),
      matching.map(event => event.title + ' · ' + event.date + ' at ' + event.startTime + ' · ' + event.location))
  }

  const { items } = await getQuestionCatalog(getSupabaseAdmin())
  const sourced = items.filter(answer => answer.sources.length > 0)
  const normalized = normalizeQuestion(question)
  const exact = sourced.find(answer => [answer.question, ...answer.aliases].some(text => normalizeQuestion(text) === normalized))
  if (exact) return reply(exact.answer, exact.sources)

  const pageQuery = normalized
    .replace(/^(?:where (?:can|do) i find|how (?:can|do) i (?:open|find|access)|(?:please )?(?:open|show me|find|go to))\s+/, '')
    .replace(/^the\s+/, '')
    .replace(/\s+page$/, '')
  const page = pages.find(item => normalizeQuestion(item.label) === pageQuery)
  if (page) return reply(`Open ${page.label} to get started.`, [page])

  const { suggestions } = routeQuestion(question, sourced)
  const related = suggestions.find(answer => answer.strong)
  if (related) {
    return reply(`Related published answer — ${related.question} ${related.answer}`, [...related.sources, reviewLink])
  }

  if (generate) return reply(await generate())

  return reply('I couldn’t find a published answer that matches. Browse Questions & Answers or request human review.', [
    reviewLink, { label: 'Search Connect to Masjid', href: '/search' },
  ])
}

async function localResults(location: string, prayer?: string) {
  const directory = { label: 'Open the masjid map and prayer times', href: `/masjids?q=${encodeURIComponent(location)}` }
  const point = await geocodeLocation(location)
  if (!point) return reply('I couldn’t identify that location. Try adding a province, state, country, or postal code.', [directory])
  const [nearby, prayers] = await Promise.allSettled([
    searchMasjidsNearby({ lat: point.lat, lng: point.lng }),
    getPrayerTimes(point.lat, point.lng),
  ])
  const links = nearby.status === 'fulfilled' ? nearby.value.masjids.slice(0, 3).map(masjid => ({
    label: masjid.name,
    href: `/masjids/${encodeURIComponent(masjid.id)}`,
  })) : []
  const allDetails = prayers.status === 'fulfilled' ? [
    `Fajr ${prayers.value.fajr}`, `Dhuhr ${prayers.value.dhuhr}`, `Asr ${prayers.value.asr}`,
    `Maghrib ${prayers.value.maghrib}`, `Isha ${prayers.value.isha}`,
  ] : []
  const details = prayer ? allDetails.filter(time => time.toLowerCase().startsWith(`${prayer} `)) : allDetails
  const timing = prayers.status === 'fulfilled'
    ? `Calculated prayer times for ${prayers.value.date ?? 'today'}. Check your masjid for iqamah and Jumu’ah times.`
    : 'Prayer times are temporarily unavailable.'
  const results = nearby.status === 'rejected' ? 'Masjid search is temporarily unavailable.' : links.length ? 'Nearby masjids are linked below.' : 'No nearby masjids were returned.'
  return reply(`${point.label}. ${timing} ${results}`, [...links, directory], details)
}

function readContext(value: unknown): AssistantContext | undefined {
  if (!value || typeof value !== 'object') return
  const { text, query, language, mode } = value as Partial<AssistantContext>
  if (typeof text === 'string' && text.length <= 500 && typeof query === 'string' && query.length <= 500
    && isLanguage(language) && (mode === 'local' || mode === 'question')) return { text, query, language, mode }
}

export async function POST(request: Request) {
  const origin = request.headers.get('origin')
  if (origin && origin !== new URL(request.url).origin) {
    return NextResponse.json({ message: 'Open the assistant on Connect to Masjid.' }, { status: 403 })
  }
  const headers = { 'Cache-Control': 'no-store' }
  let language: AssistantContext['language'] = 'en'
  try {
    const body = await request.text()
    if (body.length > 4500) return NextResponse.json({ message: 'Please shorten your request.' }, { status: 413 })
    const input = JSON.parse(body)
    const mode = input?.mode
    const text = typeof input?.text === 'string' ? input.text.trim() : ''
    if (!text || (mode !== 'local' && mode !== 'question') || text.length > (mode === 'local' ? 100 : 500)) {
      return NextResponse.json({ message: 'Enter a location or a short question.' }, { status: 400 })
    }

    const previous = readContext(input.previous)
    const priorLanguage = isLanguage(input.previousLanguage) ? input.previousLanguage : previous?.language
    const requestedLanguage: unknown = input.language
    const selectedLanguage = isLanguage(requestedLanguage) ? requestedLanguage : undefined
    language = selectedLanguage ?? scriptLanguage(text) ?? priorLanguage ?? 'en'
    const paidServices = process.env.ASSISTANT_PAID_SERVICES === 'true' && Boolean(process.env.OPENAI_API_KEY)
    if (!paidServices) {
      const curated = mode === 'question' ? findCuratedAnswer(text) : undefined
      if (curated && (!selectedLanguage || selectedLanguage === curated.language)) return NextResponse.json({ ...curated, context: { text, query: text, mode, language: curated.language } }, { headers })
      const fallback = curatedFallback(text)
      if (fallback && !selectedLanguage) return NextResponse.json(fallback, { headers })
      if (selectedLanguage && selectedLanguage !== 'en') return NextResponse.json({ message: unavailable[selectedLanguage], language: selectedLanguage }, { headers })
      const result = mode === 'local' ? await localResults(text) : await answerQuestion(text)
      return NextResponse.json({ ...result, language: 'en', context: { text, query: text, mode, language: 'en' } }, { headers })
    }

    let query = text
    if (!allowAssistantRequest(request, 'text', 20)) {
      return NextResponse.json({ message: unavailable[language], language }, { status: 429, headers })
    }
    try {
      const detected = await interpret(text, mode, previous, priorLanguage)
      language = selectedLanguage ?? detected.language
      if (detected.unclear && !priorLanguage && !selectedLanguage) return NextResponse.json({ message: clarifyLanguage[language], language }, { headers })
      if (detected.greeting && detected.greetingReply) {
        const greeting = language === detected.language ? detected.greetingReply : (await localize(language, text, detected.greetingReply, [], [])).message
        return NextResponse.json({ message: greeting, language }, { headers })
      }
      query = detected.query
    } catch (error) {
      if (language !== 'en') throw error
    }

    const result = mode === 'local'
      ? await localResults(query)
      : await answerQuestion(query, () => generateAnswer(query, 'en'))
    const context = { text, query, mode, language }
    if (language === 'en') return NextResponse.json({ ...result, language, context }, { headers })
    const translated = await localize(language, text, result.message, result.details, result.links.map(link => link.label))
    return NextResponse.json({
      message: translated.message, details: translated.details, language, context,
      links: result.links.map((link, index) => ({ ...link, label: translated.labels[index] })),
    }, { headers })
  } catch {
    return NextResponse.json({ message: unavailable[language], language }, { status: 503, headers })
  }
}
