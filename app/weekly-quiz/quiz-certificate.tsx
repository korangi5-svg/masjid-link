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
        {eligible && (
          <>
            <label className="block text-sm font-semibold" htmlFor="quiz-certificate-name">Name on certificate</label>
            <input id="quiz-certificate-name" value={name} onChange={event => setName(event.target.value)} maxLength={80} autoComplete="off" className={inputClass + ' mt-2 max-w-sm'} />
            <p className="mt-2 text-sm text-muted-foreground">Use a first name or nickname if you prefer. To keep a copy, choose Save as PDF in the print dialog.</p>
            <button type="button" className={primaryButton + ' mt-4'} disabled={!certificateName} onClick={() => window.print()}>Print or save as PDF</button>
          </>
        )}
      </section>
      {eligible && weeklyDate && certificateName && createPortal(
        <div id="quiz-certificate-print">
          <style>{`
            #quiz-certificate-print { display: none; }
            @media print {
              body:has(> #quiz-certificate-print) > :not(#quiz-certificate-print) { display: none !important; }
              #quiz-certificate-print { display: flex !important; color: #102844 !important; background: white !important; justify-content: center; align-items: center; padding: 14mm; }
              #quiz-certificate-print article { width: 100%; max-width: 170mm; border: 5px double #176955; padding: 14mm 9mm; text-align: center; break-inside: avoid; font-family: Georgia, serif; }
              #quiz-certificate-print h1 { margin: 5mm 0; font-size: 26pt; line-height: 1.15; }
              #quiz-certificate-print strong { display: block; margin: 6mm 0; font-size: 21pt; overflow-wrap: anywhere; }
              #quiz-certificate-print p { margin: 3mm 0; }
            }
          `}</style>
          <article>
            <p>Connect to Masjid</p>
            <h1>Certificate of Completion</h1>
            <p>Presented to</p>
            <strong>{certificateName}</strong>
            <p>For answering every question in the Daily Quiz and Weekly Islamic Quiz.</p>
            <p>Daily quiz · {certificateDate(dailyDate)}</p>
            <p>Weekly quiz · {certificateDate(weeklyDate)}</p>
          </article>
        </div>,
        document.body,
      )}
    </CompletionContext.Provider>
  )
}
