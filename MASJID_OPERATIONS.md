# Masjid Operations Agent

The agent runs daily through /api/cron/masjid-operations. It publishes validated event records into the existing Events and Calendar pages, keeps official masjid detail pages current, and sends in-app notices to signed-in members who opt in by following an event or masjid.

## Setup

1. Apply the new Supabase migration in a staging database first. The cron uses the existing CRON_SECRET and Supabase server key.
2. Set MASJID_OPERATIONS_SOURCES to a JSON array of approved public HTTPS sources. Use the IDs from your site's masjid pages, the final URLs (redirects are rejected), and each masjid's IANA time zone. The feed must come from the organizer or an authorized publisher.
3. Enable ASSISTANT_PAID_SERVICES and set OPENAI_API_KEY for multilingual generated replies and AI speech. ASSISTANT_PAID_VOICE can enable AI speech and transcription separately. Keys belong in server environment variables. The browser can read answers aloud when its speech service has a matching voice.
4. Deploy and call the cron route with Authorization: Bearer followed by your CRON_SECRET to check the first run. The response includes held entries, source errors and confirmed broken links. A missing event in a later feed never implies cancellation.

## Official feed

A structured source looks like this in MASJID_OPERATIONS_SOURCES:

```json
[{"masjidId":"your-masjid-id","url":"https://example.org/masjid-events.json","timeZone":"America/Toronto"}]
```

Example feed returned by that URL:

```json
{
  "profile": {
    "hours": "Daily, 6 a.m. – 10 p.m.",
    "jummah": "1:15 p.m. and 2:15 p.m.",
    "iqamah": "Fajr 6:30 a.m."
  },
  "events": [{
    "uid": "youth-program-dec-12",
    "title": "Saturday youth program",
    "category": "Youth",
    "date": "2026-12-12",
    "startTime": "18:30",
    "endTime": "20:00",
    "location": "Community hall",
    "sourceUrl": "https://example.org/programs/youth-dec-12",
    "registrationUrl": "https://example.org/register"
  }]
}
```

Profile fields also accept address (include city and postal code), phone and website. Keep the same UID when editing an event. When canceling, send the UID and status "canceled", optionally with a sourceUrl. The feed supports 100 events. Keep the items you want checked in the feed. The agent checks registration and announcement links on the configured source's own domain. External links can be displayed and their availability is unknown.

For an official HTML page, text announcement, or PNG/JPEG/WebP flyer with one event, add "format":"announcement" and a stable "uid" to the source configuration. The extraction step requires the API key. Its output must pass the same publication validation. Missing or ambiguous dates and times are held. Use structured feeds for multiple events and authoritative directory or timetable updates, with one configured source per masjid.

Notifications appear on /notifications. A user can follow an event for next-day reminders or a masjid for a weekly in-app digest and event changes. Unfollowing stops future notices. The first weekly digest is created on the first successful run in the week that has upcoming events.
