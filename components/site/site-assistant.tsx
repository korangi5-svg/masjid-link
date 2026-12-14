'use client'

import { MessageCircle, Mic, Search, Sparkles, Square, Volume2, X } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { scriptLanguage } from '@/lib/assistant-language'
import { focusRing, homePillSize, navLinks } from '@/lib/site'

const topics = [
  { label: 'Find a masjid', answer: 'Search by city or masjid name. You can also use your location from the finder.', href: '/masjids', link: 'Open masjid finder' },
  { label: 'Community events', answer: 'Browse community events and open a listing for its date, location, and details.', href: '/events', link: 'Browse events' },
  { label: 'Learning Library', answer: 'Browse Qur’an, hadith, and dua resources, plus videos and PDF guides. Each featured resource names its publisher.', href: '/resources', link: 'Open the Learning Library' },
  { label: 'Contact the team', answer: 'Use the contact page to reach the Connect to Masjid team.', href: '/contact', link: 'Open contact page' },
]

const availableTopics = [
  ...topics.slice(0, 2),
  { label: 'This weekend', answer: 'Find upcoming Friday through Sunday events and filter by neighbourhood, day, or event type.', href: '/this-weekend', link: 'Open the weekend finder' },
  { label: 'Friday prayer times', answer: 'Compare published Jumu’ah times and plan your visit.', href: '/visit-planner', link: 'Find Friday prayer times' },
  { label: 'Quiz certificate', answer: 'Complete the daily and weekly quizzes to print or save your certificate.', href: '/weekly-quiz#quiz-certificate', link: 'Open quiz certificates' },
  { label: 'Today’s lesson', answer: 'Take five minutes to read a Qur’an verse, a hadith, and a dua, then try the reflection and one small action.', href: '/daily-learning', link: 'Read today’s lesson' },
  ...topics.slice(2),
].filter(topic => topic.href !== '/events' || navLinks.some(link => link.href === '/events'))

const greeting = 'Assalamu alaikum! I can help you find pages, prayer times, events, and learning resources on Masjid Link. What would you like to explore today?'
const farewell = 'Thank you for visiting Connect to Masjid. Allah hafiz!'
const fallback = 'I couldn’t get an answer right now. Please try again.'

interface Dictation {
  lang: string
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
  onerror: ((event: { error: string }) => void) | null
  onend: (() => void) | null
  start(): void
  stop(): void
  abort(): void
}

type SpeechWindow = Window & {
  SpeechRecognition?: new () => Dictation
  webkitSpeechRecognition?: new () => Dictation
}

type Reply = { message: string; details?: string[]; links?: { href: string; label: string }[]; context?: unknown }
type Exchange = { question: string; reply?: Reply }

function spokenReply(reply: Reply) {
  return [reply.message, ...(reply.details ?? [])]
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => /[.!?。！？]$/.test(part) ? part : `${part}.`)
    .join('\n')
}

export function SiteAssistant() {
  const [open, setOpen] = useState(false)
  const [ended, setEnded] = useState(false)
  const [question, setQuestion] = useState('')
  const [history, setHistory] = useState<Exchange[]>([])
  const [listening, setListening] = useState(false)
  const [reading, setReading] = useState(false)
  const [autoRead, setAutoRead] = useState(true)
  const autoReadEnabled = useRef(true)
  const chatVisible = useRef(false)
  const greeted = useRef(false)
  const [voiceStatus, setVoiceStatus] = useState('')
  const recognition = useRef<Dictation | null>(null)
  const stopPlayback = useRef<(() => void) | null>(null)
  const request = useRef<AbortController | null>(null)
  const context = useRef<unknown>(null)
  const pending = history.some((exchange) => !exchange.reply)
  const launcher = useRef<HTMLButtonElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const transcript = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (open && window.matchMedia('(pointer: fine)').matches) input.current?.focus()
  }, [open])

  useEffect(() => {
    const log = transcript.current
    if (log) log.scrollTop = log.scrollHeight
  }, [history, open, ended])

  useEffect(() => () => {
    request.current?.abort()
    const active = recognition.current
    recognition.current = null
    active?.abort()
    stopPlayback.current?.()
    stopPlayback.current = null
  }, [])

  function stopDictation() {
    const active = recognition.current
    recognition.current = null
    active?.abort()
    setListening(false)
  }

  function stopReading() {
    stopPlayback.current?.()
    stopPlayback.current = null
    setReading(false)
  }

  function dictate() {
    if (recognition.current) {
      recognition.current.stop()
      return
    }

    const browser = window as SpeechWindow
    const Recognition = browser.SpeechRecognition ?? browser.webkitSpeechRecognition
    if (!Recognition) {
      setVoiceStatus('Voice input is unavailable in this browser. You can type your question below.')
      return
    }

    stopReading()
    const active = new Recognition()
    active.lang = 'en-CA'
    active.onresult = ({ results }) => {
      const text = results[0]?.[0]?.transcript.trim()
      if (recognition.current === active && text) {
        setQuestion(text.slice(0, 500))
        setVoiceStatus('Question ready to review and send.')
      }
    }
    active.onerror = ({ error }) => {
      if (recognition.current !== active) return
      setVoiceStatus(error === 'not-allowed'
        ? 'Allow microphone access in your browser to use voice input.'
        : 'Voice input could not capture your question. Try again or type below.')
    }
    active.onend = () => {
      if (recognition.current !== active) return
      recognition.current = null
      setListening(false)
    }

    recognition.current = active
    try {
      active.start()
      setVoiceStatus('')
      setListening(true)
    } catch {
      recognition.current = null
      setVoiceStatus('Could not start the microphone. Try again or type your question.')
    }
  }

  async function readReply(replyText?: string) {
    if (stopPlayback.current) {
      stopReading()
      setVoiceStatus('')
      if (replyText === undefined) return
    }
    if (!('AudioContext' in window)) {
      setVoiceStatus('Read aloud is unavailable in this browser.')
      return
    }

    stopDictation()
    const latest = history[history.length - 1]
    const message = replyText ?? (ended ? farewell : latest ? latest.reply ? spokenReply(latest.reply) : '' : greeting)
    if (!message) return
    const controller = new AbortController()
    let audio: AudioContext | undefined
    const cancel = () => {
      controller.abort()
      if (audio) void audio.close().catch(() => {})
    }
    stopPlayback.current = cancel
    setVoiceStatus('Preparing audio…')
    setReading(true)

    try {
      audio = new AudioContext()
      await audio.resume()
      let response = await fetch('/api/assistant/voice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: message, language: scriptLanguage(message) ?? 'en', speaker: 'arif' }),
        signal: controller.signal,
      })
      const naturalVoice = response.ok
      if (!naturalVoice) response = await fetch('/api/assistant/read-aloud', {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        body: message,
        signal: controller.signal,
      })
      if (!response.ok) throw new Error('Read aloud unavailable')
      const buffer = await audio.decodeAudioData(await response.arrayBuffer())
      if (stopPlayback.current !== cancel) return
      const source = audio.createBufferSource()
      source.buffer = buffer
      source.connect(audio.destination)
      source.onended = () => {
        if (stopPlayback.current !== cancel) return
        stopReading()
        setVoiceStatus('')
      }
      source.start()
      setVoiceStatus(naturalVoice ? 'Playing AI-generated audio.' : 'Playing basic backup voice.')
    } catch {
      if (stopPlayback.current !== cancel) return
      stopReading()
      setVoiceStatus('Audio could not play. Use the speaker to try again.')
    }
  }

  function close() {
    stopDictation()
    stopReading()
    setVoiceStatus('')
    chatVisible.current = false
    setOpen(false)
    launcher.current?.focus()
  }

  function endChat() {
    request.current?.abort()
    request.current = null
    stopDictation()
    stopReading()
    setVoiceStatus('')
    setQuestion('')
    setEnded(true)
    if (autoReadEnabled.current && chatVisible.current) void readReply(farewell)
  }

  function startChat() {
    stopReading()
    setVoiceStatus('')
    request.current?.abort()
    request.current = null
    context.current = null
    setHistory([])
    setEnded(false)
    requestAnimationFrame(() => input.current?.focus())
  }

  async function ask(value: string, topic?: (typeof availableTopics)[number]) {
    if (request.current) return
    stopDictation()
    stopReading()
    setVoiceStatus('')
    if (topic) {
      setHistory((current) => [...current, {
        question: value,
        reply: { message: topic.answer, links: [{ href: topic.href, label: topic.link }] },
      }])
      if (autoReadEnabled.current && chatVisible.current) void readReply(topic.answer)
      return
    }

    const controller = new AbortController()
    request.current = controller
    setHistory((current) => [...current, { question: value }])
    let reply: Reply = { message: fallback }
    try {
      const response = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'question', text: value, previous: context.current, siteOnly: true }),
        signal: controller.signal,
      })
      const result: Reply = await response.json()
      if (typeof result.message === 'string' && result.message.trim()) {
        reply = result
        if (response.ok && result.context) context.current = result.context
      }
    } catch {
      // Display the fallback and let the visitor submit again.
    } finally {
      if (request.current === controller) {
        request.current = null
        setHistory((current) => current.map((exchange) => exchange.reply ? exchange : { ...exchange, reply }))
        if (autoReadEnabled.current && chatVisible.current) void readReply(spokenReply(reply))
      }
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const value = question.trim()
    if (!value || pending) return
    if (/^(?:bye|goodbye|allah\s+hafiz|khuda\s+hafiz)[.! ]*$/i.test(value)) {
      endChat()
      return
    }
    ask(value)
    setQuestion('')
  }

  return (
    <div
      className="pointer-events-none fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-[70] flex flex-col items-end gap-3 sm:inset-x-auto sm:right-6 sm:bottom-6"
      onKeyDown={(event) => {
        if (open && event.key === 'Escape') close()
      }}
    >
      {open && (
        <section
          id="site-assistant"
          aria-labelledby="site-assistant-title"
          className="pointer-events-auto flex h-[min(42rem,calc(100dvh-9rem-env(safe-area-inset-bottom)))] w-full max-w-[40rem] flex-col overflow-hidden rounded-2xl border border-navy/15 bg-white text-navy shadow-2xl sm:w-[min(40rem,calc(100vw-3rem))]"
        >
          <header className="flex shrink-0 items-center gap-3 bg-linear-to-r from-navy-deep via-navy to-teal-dark px-4 py-4 text-white">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/15">
              <Sparkles aria-hidden="true" className="size-5 text-amber-200" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 id="site-assistant-title" className="text-base font-bold leading-tight">Ask Mohammad Arif Khan</h2>
              <p className="mt-1 text-sm text-white/80">Masjid Link site guide</p>
            </div>
            <button type="button" onClick={() => void readReply()} aria-label={reading ? 'Stop reading' : 'Read latest reply aloud'} title={reading ? 'Stop reading' : 'Read latest reply aloud'} className={`flex min-h-10 shrink-0 items-center gap-1.5 rounded-lg px-2 hover:bg-white/15 ${focusRing}`}>
              {reading ? <Square aria-hidden="true" className="size-4" /> : <Volume2 aria-hidden="true" className="size-5" />}
              <span className="hidden text-xs font-semibold sm:inline">{reading ? 'Stop' : 'Read aloud'}</span>
            </button>
            <button type="button" onClick={close} aria-label="Close chat" className={`grid size-10 shrink-0 place-items-center rounded-lg hover:bg-white/15 ${focusRing}`}>
              <X aria-hidden="true" className="size-5" />
            </button>
          </header>
          <div ref={transcript} role="log" aria-label="Conversation" className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain bg-slate-50 p-4 text-base leading-relaxed">
            <p className="rounded-2xl rounded-tl-sm border border-border bg-white px-3.5 py-3">{greeting}</p>
            <div className="flex flex-wrap gap-2">
              {!ended && availableTopics.map((topic) => (
                <button key={topic.href} type="button" disabled={pending} onClick={() => void ask(topic.label, topic)} className={`min-h-10 rounded-full border border-teal-dark/25 bg-white px-3 py-1.5 text-sm font-medium text-teal-dark transition-colors hover:bg-teal/10 ${focusRing}`}>
                  {topic.label}
                </button>
              ))}
            </div>
            {history.map(({ question: message, reply }, index) => (
              <div key={index} className="space-y-2">
                <p className="ml-auto w-fit max-w-[90%] rounded-2xl rounded-tr-sm bg-navy px-3.5 py-2 wrap-break-word text-white">{message}</p>
                <div className="mr-6 rounded-2xl rounded-tl-sm border border-border bg-white px-3.5 py-3">
                  <p className="whitespace-pre-line wrap-break-word">{reply?.message ?? 'Looking through Masjid Link…'}</p>
                  {!!reply?.details?.length && (
                    <ul className="mt-2 list-disc pl-5">
                      {reply.details.map((detail, index) => <li key={index}>{detail}</li>)}
                    </ul>
                  )}
                  {reply?.links?.filter(({ href }) => /^\/(?![\\/])|^https?:\/\//i.test(href)).map(({ href, label }, index) => (
                    <Link key={index} href={href} onClick={close} className={`mt-2 block rounded text-sm font-semibold text-teal-dark underline underline-offset-4 ${focusRing}`}>
                      {label}
                    </Link>
                  ))}
                </div>
              </div>
            ))}
            {ended && (
              <p className="rounded-2xl rounded-tl-sm border border-border bg-white px-3.5 py-3">{farewell}</p>
            )}
          </div>
          <label className="flex items-center gap-2 px-3 pt-2 text-xs font-medium text-navy">
            <input type="checkbox" checked={autoRead} onChange={(event) => {
              const enabled = event.currentTarget.checked
              autoReadEnabled.current = enabled
              setAutoRead(enabled)
              if (!enabled) {
                stopReading()
                setVoiceStatus('')
              }
            }} className="accent-teal-dark" />
            Read replies automatically
          </label>
          {(listening || voiceStatus) && (
            <p role="status" className="shrink-0 border-t border-border bg-slate-50 px-4 py-2 text-sm">
              {listening ? 'Listening… Tap the microphone again to stop.' : voiceStatus}
            </p>
          )}
          {ended ? (
            <div className="flex shrink-0 justify-end border-t border-border p-3">
              <button type="button" onClick={startChat} className={`rounded-lg bg-navy px-4 py-2 text-sm font-semibold text-white ${focusRing}`}>Start a new chat</button>
            </div>
          ) : (
            <div className="shrink-0 border-t border-border">
              <form onSubmit={submit} className="flex gap-2 px-3 pt-3">
                <label htmlFor="site-assistant-question" className="sr-only">Your question</label>
                <input
                  ref={input}
                  id="site-assistant-question"
                  value={question}
                  onChange={(event) => setQuestion(event.target.value)}
                  placeholder="Search or ask about Masjid Link"
                  maxLength={500}
                  className={`min-w-0 flex-1 rounded-lg border border-border px-3 py-2 text-base ${focusRing}`}
                />
                <button type="button" onClick={dictate} aria-label={listening ? 'Stop voice input' : 'Speak your question'} title={listening ? 'Stop voice input' : 'Speak your question'} className={`grid min-h-11 w-11 shrink-0 place-items-center rounded-lg border border-border text-teal-dark hover:bg-teal/10 ${focusRing}`}>
                  {listening ? <Square aria-hidden="true" className="size-4" /> : <Mic aria-hidden="true" className="size-5" />}
                </button>
                <button type="submit" disabled={pending || !question.trim()} className={`rounded-lg bg-navy px-4 py-2 text-sm font-semibold text-white transition-colors enabled:hover:bg-brand-blue disabled:opacity-50 ${focusRing}`} aria-label="Search or send question"><Search className="size-5" aria-hidden="true" /></button>
              </form>
              <div className="flex justify-end px-3 py-2">
                <button type="button" onClick={endChat} className={`rounded px-2 py-1 text-sm font-medium text-teal-dark hover:underline ${focusRing}`}>End chat</button>
              </div>
            </div>
          )}
        </section>
      )}
      <button
        ref={launcher}
        type="button"
        aria-expanded={open}
        aria-controls={open ? 'site-assistant' : undefined}
        onClick={() => {
          if (open) { close(); return }
          chatVisible.current = true
          setOpen(true)
          if (!greeted.current) {
            greeted.current = true
            void readReply()
          }
        }}
        className={`pointer-events-auto ${homePillSize} gap-3 rounded-full bg-navy px-3 text-lg font-bold text-white shadow-xl sm:text-xl transition-colors hover:bg-brand-blue ${focusRing}`}
      >
        <MessageCircle aria-hidden="true" className="size-6 shrink-0 sm:size-7" />
        {open ? 'Hide chat' : 'Ask Mohammad Arif Khan'}
      </button>
    </div>
  )
}
