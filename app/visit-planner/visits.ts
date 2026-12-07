type Visit = {
  id: string
  name: string
  address: string
  neighbourhoods: string
  postalCode: string
  source: string
  sessions: { minutes: number; label: string }[]
  parking?: string
}

export const visits: Visit[] = [
  { id: 'abu-huraira-center', name: 'Abu Huraira Center', address: '270 Yorkland Blvd, North York, ON M2J 5C9', neighbourhoods: 'North York Henry Farm Don Valley', postalCode: 'M2J', source: 'https://themasjidapp.org/en-us/ahc', sessions: [{ minutes: 750, label: '12:30 p.m.' }, { minutes: 820, label: '1:40 p.m.' }], parking: 'The centre uses 270 and 280 Yorkland Blvd. Confirm the prayer entrance with the centre.' },
  { id: 'masjid-darus-salaam-overlea', name: 'Masjid Darus Salaam', address: '20 Overlea Blvd, Toronto, ON M4H 1A4', neighbourhoods: 'Thorncliffe Park East York Flemingdon Park Islamic Society of Toronto', postalCode: 'M4H', source: 'https://www.islamicsocietyoftoronto.com/', sessions: [], parking: 'The masjid asks visitors to avoid the plaza at 25 Overlea Blvd and the East York Town Centre mall parking.' },
  { id: 'toronto-islamic-centre', name: 'Toronto Islamic Centre', address: '817 Yonge St, Toronto, ON M4W 2G9', neighbourhoods: 'Downtown Yonge Bloor Yorkville', postalCode: 'M4W', source: 'https://torontoislamiccentre.com/prayer', sessions: [{ minutes: 750, label: '12:30 p.m. khutbah · 1 p.m. iqamah' }, { minutes: 810, label: '1:30 p.m. khutbah · 2 p.m. iqamah' }] },
  { id: 'agincourt-muslim-association', name: 'Agincourt Muslim Association (Namira Musallah)', address: '3609B Sheppard Ave E, Scarborough, ON M1T 3K8', neighbourhoods: 'Scarborough Agincourt Birchmount', postalCode: 'M1T', source: 'https://agincourtma.org/', sessions: [{ minutes: 780, label: '1 p.m.' }, { minutes: 840, label: '2 p.m.' }], parking: 'Basement entrance at the rear, below Rexall. Use marked spaces or permitted street parking.' },
  { id: 'masjid-al-faisal', name: 'Masjid Al Faisal', address: '3551 Victoria Park Ave, Scarborough, ON M1W 2H2', neighbourhoods: 'Scarborough L’Amoreaux Willowdale', postalCode: 'M1W', source: 'https://masjidalfaisal.com/', sessions: [] },
]

export function matchesVisit(query: string, visit: Visit) {
  const normalized = query.trim().toLowerCase()
  const compact = normalized.replace(/\s+/g, '')
  if (/^[a-z]\d[a-z](?:\d[a-z]\d)?$/.test(compact)) return compact.startsWith(visit.postalCode.toLowerCase())
  const text = [visit.name, visit.address, visit.neighbourhoods, 'Toronto'].join(' ').toLowerCase()
  return normalized.split(/\s+/).every(term => text.includes(term))
}
