import assert from 'node:assert/strict'
import test from 'node:test'
import { dateInZone, readOperationsFeed } from '../lib/services/masjid-operations-input'

const source = { masjidId: 'example', url: 'https://example.org/events.json', timeZone: 'America/Toronto' }
const event = { uid: 'youth-dec', date: '2026-12-12', title: 'Youth night', category: 'Youth',
  startTime: '18:00', endTime: '20:00', location: 'Main hall', registrationUrl: 'https://example.org/register' }

test('publication, rescheduling and cancellation use one stable event identity', () => {
  const initial = readOperationsFeed({ events: [event] }, source)
  const moved = readOperationsFeed({ events: [{ ...event, date: '2026-12-13' }] }, source)
  const canceled = readOperationsFeed({ events: [{ uid: event.uid, status: 'canceled' }] }, source)
  assert.equal(initial.issues.length, 0)
  assert.equal(initial.events[0].id, moved.events[0].id)
  assert.equal(initial.events[0].id, canceled.events[0].id)
  assert.equal(canceled.events[0].status, 'canceled')
  assert.equal(initial.events[0].registration_url, event.registrationUrl)
})

test('invalid dates, ambiguous duplicate IDs and unsafe URLs are held', () => {
  const result = readOperationsFeed({ events: [
    event, { ...event, date: '2026-12-13' },
    { ...event, uid: 'bad-date', date: '2026-02-30' },
    { ...event, uid: 'bad-link', registrationUrl: 'javascript:alert(1)' },
  ] }, source)
  assert.deepEqual(result.events, [])
  assert.equal(result.issues.length, 3)
})

test('duplicate titles and times from separate feed IDs are held', () => {
  const result = readOperationsFeed({ events: [event, { ...event, uid: 'other' }] }, source)
  assert.deepEqual(result.events, [])
  assert.equal(result.issues.length, 1)
})

test('local calendar date respects the source time zone', () => {
  assert.equal(dateInZone(new Date('2026-12-12T02:00:00Z'), source.timeZone), '2026-12-11')
})
