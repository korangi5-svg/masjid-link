'use client'

import { MessageCircle, X } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { focusRing, navLinks } from '@/lib/site'

const topics = [
  { label: 'Find a masjid', answer: 'Search by city or masjid name. You can also use your location from the finder.', href: '/masjids', link: 'Open masjid finder', keywords: /\b(masjids?|mosques?|nearby|directions|map|parking|prayer|jummah|salah)\b/i },
  { label: 'Community events', answer: 'Browse community events and open a listing for its date, location, and details.', href: '/events', link: 'Browse events', keywords: /\b(events?|programs?|classes|workshops?|lectures?)\b/i },
  { label: 'Islamic resources', answer: 'Explore the Islamic resources available on the site.', href: '/resources', link: 'Explore resources', keywords: /\b(resources?|quran|radio|learn|islamic)\b/i },
  { label: 'Contact the team', answer: 'Use the contact page to reach the Connect to Masjid team.', href: '/contact', link: 'Open contact page', keywords: /\b(contact|support|feedback|email|team|report)\b/i },
]

const availableTopics = topics.filter((topic) => navLinks.some(({ href }) => href === topic.href))

type Exchange = { question: string; topic?: (typeof topics)[number] }

export function SiteAssistant() {
  const [open, setOpen] = useState(false)
  const [ended, setEnded] = useState(false)
  const [question, setQuestion] = useState('')
  const [history, setHistory] = useState<Exchange[]>([])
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

  function close() {
    setOpen(false)
    launcher.current?.focus()
  }

  function endChat() {
    setQuestion('')
    setEnded(true)
  }

  function startChat() {
    setHistory([])
    setEnded(false)
    requestAnimationFrame(() => input.current?.focus())
  }

  function ask(value: string, topic = availableTopics.find(({ keywords }) => keywords.test(value))) {
    setHistory((current) => [...current, { question: value, topic }])
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const value = question.trim()
    if (!value) return
    if (/^(?:bye|goodbye|allah\s+hafiz|khuda\s+hafiz)[.! ]*$/i.test(value)) {
      endChat()
      return
    }
    ask(value)
    setQuestion('')
  }

  return (
    <div
      className="pointer-events-none fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 flex flex-col items-end gap-3 sm:inset-x-auto sm:right-6 sm:bottom-6"
      onKeyDown={(event) => {
        if (open && event.key === 'Escape') close()
      }}
    >
      {open && (
        <section
          id="site-assistant"
          aria-labelledby="site-assistant-title"
          className="pointer-events-auto flex max-h-[calc(100dvh-7rem)] w-full max-w-96 flex-col overflow-hidden rounded-2xl border border-navy/15 bg-white text-navy shadow-2xl sm:w-96"
        >
          <header className="flex shrink-0 items-center gap-3 bg-navy px-4 py-4 text-white">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/15">
              <MessageCircle aria-hidden="true" className="size-5" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 id="site-assistant-title" className="text-base leading-tight font-semibold">Arif</h2>
              <p className="mt-1 text-sm text-white/80">Automated Masjid Assistant</p>
            </div>
            <button type="button" onClick={close} aria-label="Close chat" className={`grid size-10 shrink-0 place-items-center rounded-lg hover:bg-white/15 ${focusRing}`}>
              <X aria-hidden="true" className="size-5" />
            </button>
          </header>
          <div ref={transcript} role="log" aria-label="Conversation" className="min-h-0 space-y-4 overflow-y-auto overscroll-contain bg-slate-50 p-4 text-base leading-relaxed">
            <p className="rounded-2xl rounded-tl-sm border border-border bg-white px-3.5 py-3">Assalam o Allaikum! I’m Arif, your Connect to Masjid assistant. How can I help you today?</p>
            <div className="flex flex-wrap gap-2">
              {!ended && availableTopics.map((topic) => (
                <button key={topic.href} type="button" onClick={() => ask(topic.label, topic)} className={`min-h-10 rounded-full border border-teal-dark/25 bg-white px-3 py-1.5 text-sm font-medium text-teal-dark transition-colors hover:bg-teal/10 ${focusRing}`}>
                  {topic.label}
                </button>
              ))}
            </div>
            {history.map(({ question: message, topic }, index) => (
              <div key={index} className="space-y-2">
                <p className="ml-auto w-fit max-w-[90%] rounded-2xl rounded-tr-sm bg-navy px-3.5 py-2 wrap-break-word text-white">{message}</p>
                <div className="mr-6 rounded-2xl rounded-tl-sm border border-border bg-white px-3.5 py-3">
                  <p>{topic?.answer ?? 'I can help you navigate the website. For this question, please contact the Connect to Masjid team.'}</p>
                  <Link href={topic?.href ?? '/contact'} onClick={close} className={`mt-2 inline-block rounded text-sm font-semibold text-teal-dark underline underline-offset-4 ${focusRing}`}>
                    {topic?.link ?? 'Open contact page'}
                  </Link>
                </div>
              </div>
            ))}
            {ended && (
              <p className="rounded-2xl rounded-tl-sm border border-border bg-white px-3.5 py-3">Thank you for visiting Connect to Masjid. Allah hafiz!</p>
            )}
          </div>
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
                placeholder="Type your question"
                maxLength={250}
                className={`min-w-0 flex-1 rounded-lg border border-border px-3 py-2 text-base ${focusRing}`}
              />
              <button type="submit" disabled={!question.trim()} className={`rounded-lg bg-navy px-4 py-2 text-sm font-semibold text-white transition-colors enabled:hover:bg-brand-blue disabled:opacity-50 ${focusRing}`}>Send</button>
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
        onClick={() => open ? close() : setOpen(true)}
        className={`pointer-events-auto inline-flex min-h-12 items-center gap-2 rounded-full bg-navy px-4 py-3 text-sm font-semibold text-white shadow-lg transition-colors hover:bg-brand-blue ${focusRing}`}
      >
        <MessageCircle aria-hidden="true" className="size-5" />
        {open ? 'Hide chat' : 'Chat with Arif'}
      </button>
    </div>
  )
}
