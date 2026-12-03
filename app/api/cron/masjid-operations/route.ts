import { NextResponse } from 'next/server'
import { runMasjidOperations } from '@/lib/services/masjid-operations'

export const dynamic = 'force-dynamic'
export const maxDuration = 300

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET
  if (!secret || request.headers.get('authorization') !== 'Bearer ' + secret) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const report = await runMasjidOperations()
    return NextResponse.json(report, { status: report.failed ? 502 : 200 })
  } catch (error) {
    console.error('[masjid operations]', error)
    return NextResponse.json({ error: 'Masjid operations could not finish' }, { status: 503 })
  }
}
