'use client'

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { inputClass, primaryButton } from '@/lib/site'

type QuizKind = 'daily' | 'weekly'
type Completion = Partial<Record<QuizKind, string>>
const CompletionContext = createContext((kind: QuizKind, date: string) => {
  void kind
  void date
})
const storagePrefix = 'masjid-link:quiz-completed:'

export const useQuizCompletion = () => useContext(CompletionContext)

function certificateDate(date: string) {
  return new Intl.DateTimeFormat('en-CA', { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(date + 'T12:00:00Z'))
}

const certificateStyles = `
  .quiz-award { position: relative; isolation: isolate; margin: 0; border: 2px solid #aa8144; padding: clamp(1.8rem, 6vw, 3.8rem) clamp(1.25rem, 5vw, 3rem); color: #142b45; background: #fffdf7; text-align: center; font-family: Georgia, 'Times New Roman', serif; }
  .quiz-award::before { position: absolute; inset: .45rem; border: 1px solid #aa8144; pointer-events: none; content: ''; }
  .quiz-award-corner { position: absolute; width: 1rem; height: 1rem; border: 1px solid #aa8144; background: #fffdf7; transform: rotate(45deg); }
  .quiz-award-corner:nth-child(1) { top: .12rem; left: .12rem; }
  .quiz-award-corner:nth-child(2) { top: .12rem; right: .12rem; }
  .quiz-award-corner:nth-child(3) { bottom: .12rem; left: .12rem; }
  .quiz-award-corner:nth-child(4) { bottom: .12rem; right: .12rem; }
  .quiz-award-seal { display: grid; place-items: center; width: 3rem; height: 3rem; margin: 0 auto .8rem; border: 3px double #aa8144; border-radius: 50%; color: #795522; font-size: 1.5rem; }
  .quiz-award-brand { margin: 0; font: 700 .75rem/1.5 system-ui, sans-serif; letter-spacing: .18em; text-transform: uppercase; }
  .quiz-award-location { margin: .15rem 0 .45rem; color: #62491f; font: .76rem/1.4 system-ui, sans-serif; }
  .quiz-award-title { margin: .5rem auto .8rem; font-size: clamp(1.65rem, 5vw, 3.1rem); line-height: 1.1; font-weight: 400; text-wrap: balance; }
  .quiz-award-label { margin: 0; font: 600 .72rem/1.5 system-ui, sans-serif; letter-spacing: .12em; text-transform: uppercase; color: #62491f; }
  .quiz-award-name { display: block; width: fit-content; max-width: 100%; margin: .3rem auto .75rem; border-bottom: 1px solid #aa8144; padding: 0 .65rem .4rem; font-size: clamp(1.4rem, 5vw, 2.35rem); font-weight: 400; line-height: 1.16; overflow-wrap: anywhere; }
  .quiz-award-copy { max-width: 34ch; margin: 0 auto 1.2rem; line-height: 1.5; }
  .quiz-award-dates { display: flex; justify-content: center; flex-wrap: wrap; gap: .65rem 1.5rem; font: .8rem/1.4 system-ui, sans-serif; }
  .quiz-award-dates dt { color: #62491f; font-weight: 650; }
  #quiz-certificate-print { display: none; }
  @media print {
    body:has(> #quiz-certificate-print) > :not(#quiz-certificate-print) { display: none !important; }
    #quiz-certificate-print { display: block !important; padding: 8mm 0; }
    #quiz-certificate-print .quiz-award { max-width: 175mm; padding: 12mm 9mm; margin: 0 auto; break-inside: avoid; print-color-adjust: exact; -webkit-print-color-adjust: exact; }
    #quiz-certificate-print .quiz-award-title { font-size: 29pt; }
    #quiz-certificate-print .quiz-award-name { font-size: 23pt; }
  }
`

function CertificateDesign({ name, dailyDate, weeklyDate }: { name: string; dailyDate: string; weeklyDate: string }) {
  return (
    <article className="quiz-award" aria-label="Certificate of completion">
      {[1, 2, 3, 4].map(corner => <span key={corner} className="quiz-award-corner" aria-hidden="true" />)}
      <span className="quiz-award-seal" aria-hidden="true">✦</span>
      <p className="quiz-award-brand">Connect to Masjid</p>
      <p className="quiz-award-location">Toronto, ON, Canada</p>
      <h3 className="quiz-award-title">Certificate of Completion</h3>
      <p className="quiz-award-label">Presented to</p>
      <strong className="quiz-award-name" dir="auto">{name || 'Your name'}</strong>
      <p className="quiz-award-copy">For completing the Daily Quiz and the Weekly Islamic Quiz.</p>
      <dl className="quiz-award-dates">
        <div><dt>Daily Quiz</dt><dd><time dateTime={dailyDate}>{certificateDate(dailyDate)}</time></dd></div>
        <div><dt>Weekly Islamic Quiz</dt><dd><time dateTime={weeklyDate}>{certificateDate(weeklyDate)}</time></dd></div>
      </dl>
    </article>
  )
}

export function QuizCertificate({ dailyDate, weeklyDate, children }: {
  dailyDate: string
  weeklyDate?: string
  children: ReactNode
}) {
  const [completion, setCompletion] = useState<Completion>({})
  const [name, setName] = useState('')

  useEffect(() => {
    try {
      const daily = localStorage.getItem(storagePrefix + 'daily')
      const weekly = localStorage.getItem(storagePrefix + 'weekly')
      setCompletion(current => ({ daily: current.daily ?? daily ?? undefined, weekly: current.weekly ?? weekly ?? undefined }))
    } catch {
      // Completion remains available in memory if browser storage is disabled.
    }
  }, [])

  const complete = useCallback((kind: QuizKind, date: string) => {
    setCompletion(current => current[kind] === date ? current : { ...current, [kind]: date })
    try { localStorage.setItem(storagePrefix + kind, date) } catch {}
  }, [])

  const dailyDone = completion.daily === dailyDate
  const weeklyDone = Boolean(weeklyDate && completion.weekly === weeklyDate)
  const certificateName = name.trim()
  const eligible = dailyDone && weeklyDone

  return (
    <CompletionContext.Provider value={complete}>
      {children}
      <section id="quiz-certificate" aria-labelledby="quiz-certificate-title" className="mt-10 scroll-mt-6 rounded-2xl border border-border bg-surface p-5 sm:p-7">
        <h2 id="quiz-certificate-title" className="text-2xl font-bold text-navy">Quiz Completion Certificate</h2>
        <p className="mt-2">Answer every question in today’s Daily Quiz and the current Weekly Islamic Quiz to earn your certificate.</p>
        <ul aria-live="polite" className="my-4 space-y-1 text-sm">
          <li><a href="#daily-quiz" className="font-semibold underline">Daily Quiz</a> · {dailyDone ? 'Complete' : 'Incomplete'}</li>
          <li><a href="#weekly-quiz" className="font-semibold underline">Weekly Islamic Quiz</a> · {weeklyDone ? 'Complete' : 'Incomplete'}</li>
        </ul>
        {eligible && weeklyDate && (
          <>
            <style>{certificateStyles}</style>
            <label className="block text-sm font-semibold" htmlFor="quiz-certificate-name">Name on certificate</label>
            <input id="quiz-certificate-name" value={name} onChange={event => setName(event.target.value)} maxLength={80} autoComplete="off" className={inputClass + ' mt-2 max-w-sm'} />
            <p className="mt-2 text-sm text-muted-foreground">Use a first name or nickname if you prefer. To keep a copy, choose Save as PDF in the print dialog.</p>
            <div className="mt-5"><CertificateDesign name={certificateName} dailyDate={dailyDate} weeklyDate={weeklyDate} /></div>
            <button type="button" className={primaryButton + ' mt-4'} disabled={!certificateName} onClick={() => window.print()}>Print or save as PDF</button>
          </>
        )}
      </section>
      {eligible && weeklyDate && certificateName && createPortal(
        <div id="quiz-certificate-print">
          <CertificateDesign name={certificateName} dailyDate={dailyDate} weeklyDate={weeklyDate} />
        </div>,
        document.body,
      )}
    </CompletionContext.Provider>
  )
}
