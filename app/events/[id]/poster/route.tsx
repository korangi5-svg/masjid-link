import { ImageResponse } from 'next/og'
import { getEventById, formatEventDate } from '@/lib/services/events'

export const dynamic = 'force-dynamic'

async function qrImage(url: string) {
  const api = new URL('https://api.qrserver.com/v1/create-qr-code/')
  api.search = new URLSearchParams({ size: '300x300', qzone: '4', data: url }).toString()
  const response = await fetch(api, { signal: AbortSignal.timeout(5000), next: { revalidate: 86400 } })
  if (!response.ok || !response.headers.get('content-type')?.startsWith('image/png')) throw new Error('QR image unavailable')
  return 'data:image/png;base64,' + Buffer.from(await response.arrayBuffer()).toString('base64')
}

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const event = await getEventById(id)
  if (!event) return new Response('Event not found.', { status: 404 })

  const url = 'https://masjid-link.vercel.app/events/' + encodeURIComponent(event.id)
  let qr: string | null = null
  try { qr = await qrImage(url) } catch {}
  const title = event.title.length > 135 ? event.title.slice(0, 132) + '…' : event.title

  return new ImageResponse(
    <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', width: '100%', height: '100%', padding: 86, background: 'linear-gradient(145deg,#08263e,#103d56 56%,#126453)', color: '#fff' }}>
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <div style={{ display: 'flex', color: '#f3d8a0', fontSize: 34, letterSpacing: 4 }}>CONNECT TO MASJID</div>
        <div style={{ display: 'flex', width: 108, height: 4, marginTop: 22, background: '#f3d8a0' }} />
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
        <div style={{ display: 'flex', fontSize: title.length > 70 ? 55 : 78, lineHeight: 1.08, fontWeight: 700 }}>{title}</div>
        <div style={{ display: 'flex', fontSize: 38, color: '#f3d8a0' }}>{formatEventDate(event.date)}</div>
        <div style={{ display: 'flex', fontSize: 37 }}>{event.startTime} – {event.endTime} · Toronto time</div>
        <div style={{ display: 'flex', fontSize: 34, color: '#e3f6f0' }}>{event.location}</div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 30 }}>
        {qr && <img src={qr} alt="" width={180} height={180} />}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'flex', fontSize: 28, color: '#f3d8a0' }}>{qr ? 'Scan for event details' : 'Find this event on Masjid Link'}</div>
          <div style={{ display: 'flex', fontSize: 25 }}>masjid-link.vercel.app/events</div>
        </div>
      </div>
    </div>,
    { width: 1080, height: 1350, headers: { 'Content-Disposition': 'attachment; filename="masjid-link-event.png"', 'Cache-Control': 'no-store' } },
  )
}
