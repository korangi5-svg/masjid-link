'use client'

import { useSyncExternalStore } from 'react'
import { secondaryButton } from '@/lib/site'

const key = 'masjid-link:saved-week:v1'
const update = 'masjid-link:saved-week-change'
type Kind = 'masjids' | 'events'
type Saved = Record<Kind, string[]>
const empty: Saved = { masjids: [], events: [] }
let memorySnapshot = ''

function subscribe(callback: () => void) {
  window.addEventListener('storage', callback)
  window.addEventListener(update, callback)
  return () => { window.removeEventListener('storage', callback); window.removeEventListener(update, callback) }
}

function snapshot() {
  try { return localStorage.getItem(key) ?? memorySnapshot } catch { return memorySnapshot }
}

function read(raw: string): Saved {
  try {
    const value = JSON.parse(raw)
    const ids = (kind: Kind) => Array.isArray(value?.[kind]) ? value[kind].filter((id: unknown) => typeof id === 'string').slice(0, 100) : []
    return { masjids: ids('masjids'), events: ids('events') }
  } catch { return empty }
}

export function useSavedWeek() {
  return read(useSyncExternalStore(subscribe, snapshot, () => ''))
}

export function SaveWeekItem({ kind, id, label }: { kind: Kind; id: string; label?: string }) {
  const saved = useSavedWeek()[kind].includes(id)
  const subject = kind === 'events' ? 'event' : 'masjid'

  function toggle() {
    const current = read(snapshot())
    const ids = current[kind]
    current[kind] = ids.includes(id) ? ids.filter(item => item !== id) : [id, ...ids].slice(0, 100)
    memorySnapshot = JSON.stringify(current)
    try { localStorage.setItem(key, memorySnapshot) } catch {}
    window.dispatchEvent(new Event(update))
  }

  return <button type="button" aria-pressed={saved} aria-label={label ? (saved ? 'Remove ' : 'Save ') + label : undefined} className={secondaryButton} onClick={toggle}>
    {saved ? 'Saved ' + subject + ' ✓' : 'Save ' + subject}
  </button>
}
