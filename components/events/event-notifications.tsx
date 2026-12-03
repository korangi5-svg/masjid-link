'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { useAuth } from '@/components/auth/auth-provider'
import { secondaryButton } from '@/lib/site'
import { getSupabase } from '@/lib/supabase'

type Kind = 'event' | 'masjid'

export function EventFollow({ kind, target }: { kind: Kind; target: string }) {
  const { user, loading } = useAuth()
  const userId = user?.id
  const [following, setFollowing] = useState<boolean>()
  const [busy, setBusy] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  useEffect(() => {
    const db = getSupabase()
    if (!db || !userId) return
    const controller = new AbortController()
    void db.from('masjid_operation_follows').select('target').eq('user_id', userId)
      .eq('kind', kind).eq('target', target).abortSignal(controller.signal).maybeSingle().then(({ data, error }) => {
        if (controller.signal.aborted) return
        if (error) setErrorMessage('Event notifications are currently unavailable.')
        else setFollowing(Boolean(data))
      })
    return () => controller.abort()
  }, [kind, target, userId])

  const subject = kind === 'event' ? 'event' : 'masjid'
  if (loading || !getSupabase()) return null
  if (!userId) return <Link href="/login" className={secondaryButton}>Sign in to follow this {subject}</Link>

  async function toggle() {
    const db = getSupabase()
    if (!db || !userId || following === undefined) return
    setBusy(true)
    const query = db.from('masjid_operation_follows')
    const { error } = await (following ? query.delete().eq('user_id', userId).eq('kind', kind).eq('target', target)
      : query.insert({ user_id: userId, kind, target }))
    if (error) setErrorMessage('Could not save your preference. Please try again.')
    else { setFollowing(!following); setErrorMessage('') }
    setBusy(false)
  }

  return <div>
    <button className={secondaryButton} type="button" onClick={toggle} disabled={busy || following === undefined} aria-pressed={following}>
      {following ? 'Unfollow' : 'Follow this ' + subject}
    </button>
    <p className="mt-1 text-sm text-muted-foreground">Get {kind === 'event' ? 'reminders and changes' : 'weekly event summaries and changes'} in <Link className="underline" href="/notifications">Notifications</Link>.</p>
    {errorMessage && <p role="status" className="text-sm">{errorMessage}</p>}
  </div>
}

type Notice = { notice_key: string; title: string; body: string; href: string }

export function EventNotifications() {
  const { user, loading } = useAuth()
  const userId = user?.id
  const [result, setResult] = useState<{ userId: string; notices: Notice[] | null }>()
  useEffect(() => {
    const db = getSupabase()
    if (!db || !userId) return
    const controller = new AbortController()
    void db.from('masjid_operation_notices').select('notice_key,title,body,href').eq('user_id', userId)
      .order('created_at', { ascending: false }).limit(30).abortSignal(controller.signal).then(({ data, error }) => {
        if (!controller.signal.aborted) setResult({ userId, notices: error ? null : data })
      })
    return () => controller.abort()
  }, [userId])
  if (!getSupabase() || loading) return null
  const notices = result?.userId === userId ? result?.notices : undefined
  return <section className="my-8 rounded-xl border border-border p-5">
    <h2 className="text-xl font-bold text-navy">Masjid and event updates</h2>
    {!userId ? <Link className="mt-2 inline-block underline" href="/login">Sign in to see your updates</Link>
      : notices?.length ? <ul className="mt-3 divide-y divide-border">
        {notices.map(notice => <li key={notice.notice_key} className="py-3">
          <Link className="font-semibold underline" href={notice.href}>{notice.title}</Link>
          <p className="text-sm text-muted-foreground">{notice.body}</p>
        </li>)}
      </ul> : <p className="mt-2 text-sm" role="status">{notices === null ? 'Updates are temporarily unavailable.' : notices ? 'No updates yet.' : 'Loading updates…'}</p>}
  </section>
}
