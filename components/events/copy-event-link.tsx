'use client'

import { useState } from 'react'
import { secondaryButton } from '@/lib/site'

export function CopyEventLink({ url }: { url: string }) {
  const [status, setStatus] = useState<'idle' | 'copied' | 'fallback'>('idle')

  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
      setStatus('copied')
    } catch {
      setStatus('fallback')
    }
  }

  return (
    <div>
      <button type="button" className={secondaryButton} onClick={copy}>Copy link</button>
      {status === 'copied' && <p className="mt-1 text-sm" role="status">Link copied.</p>}
      {status === 'fallback' && <input className="mt-2 block w-full rounded border p-2 text-sm" aria-label="Event link" value={url} readOnly onFocus={event => event.currentTarget.select()} />}
    </div>
  )
}
