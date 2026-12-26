// Compare published inputs without making requests or changing any files.
const fs = require('node:fs')
const path = require('node:path')
const {fixtureIds, kick} = require('../pulse/broadcast.js')

const hour = 3600000
const active = row => row && !row[4] && row[0]?.length === 16
const direct = url => String(url || '').match(/[?&]fixture=(\d+)(?:&|$)/)?.[1]
const numeric = id => /^\d+$/.test(id)

function audit({index, home, lineups, listings, players = []}, now = Date.now()) {
  const counts = {calendar: 0, home: 0, matches: 0, listings: 0, players: 0}
  const issues = new Set()
  const warn = (kind, id) => issues.add(kind + '/' + id)
  const inside = t => t >= now && t < now + 72 * hour
  const events = index?.events
  if (!events) return {counts, issues: []}
  const seen = new Set()
  const rows = Object.entries(events).filter(([, r]) => active(r))
  const future = rows.filter(([, r]) => inside(kick(r[0])))
  const sameTeam = (a,b) => a && b && (a === String(b) || index.teams?.[a]?.[1] === b)
  const inactive = new Set(['cancelled','canceled','postponed','pending','suspended','post','ft','ended'])
  const current = rec => rec && !inactive.has(rec.state || rec.status)
  const homeStart = kick(home?.day + 'T00:00')
  // club_calendar.home_schedule includes days -2 through +10, plus selected later games.
  const homeRange = t => home?.events && t >= homeStart - 48 * hour && t < homeStart + 264 * hour
  const revisions = new Set((index.history || []).map(r => r[0] + '/' + r[1]))
  const revised = (id, t) => revisions.has(id + '/' + t) && events[id]?.[0] !== t

  for (const [id, row] of future) {
    seen.add(fixtureIds(index, id)[0])
    const link = direct(row[6])
    if (link && numeric(id) && link !== id) warn('fixture-link', id)
    if (!homeRange(kick(row[0]))) continue
    const small = home.events[id]
    if (!small) warn('home-missing', id)
    else if (active(small)) {
      counts.home++
      if (small[0] !== row[0]) warn('home-time', id)
      if (small[1] !== row[1] || small[2] !== row[2] || direct(small[6]) !== link) warn('home-pair', id)
    }
  }
  counts.calendar = seen.size
  for (const [id, row] of Object.entries(home?.events || {})) {
    if (!active(row) || !inside(kick(row[0])) || !homeRange(kick(row[0]))) continue
    if (!events[id]) warn('calendar-missing', id)
    else if (active(events[id]) && events[id][0] !== row[0]) warn('home-time', id)
  }

  // Require a direct match only when the feed itself listed it at its last
  // discovery, already inside that snapshot's 72h window. Cups outside the
  // player roster can enter the feed as late as two hours before kick-off.
  const meta = lineups?._meta
  const discovered = Date.parse(meta?.discovered)
  const tracked = new Set(Object.values(index.players || {}).filter(Boolean))
  for (const [id, [t,a,b]] of Object.entries(meta?.extra || {})) {
    if (!inside(kick(t)) || !(kick(t) <= discovered + 72 * hour) || lineups[id] || meta.retry?.[id]) continue
    if (!tracked.has(a) && !tracked.has(b)) continue
    if (future.some(([,r]) => r[0] === t && r.slice(1,3).some(k => k === a || k === b)))
      warn('match-missing', id)
  }

  // Route by fixture ID first, including both subscriptions for a Korean derby.
  for (const [id, rec] of Object.entries(lineups || {})) {
    if (!numeric(id) || !current(rec) || !rec.t) continue
    const ids = fixtureIds(index, id, rec)
    const row = events[ids[0]]
    if (!active(row) || !(inside(kick(rec.t)) || inside(kick(row[0])))) continue
    counts.matches++
    const sourceId = rec.u?.match?.(/#(\d+)$/)?.[1]
    if (sourceId && sourceId !== id) warn('match-link', id)
    if (rec.t !== row[0] && !revised(id, rec.t)) warn('match-time', id)
    if (row[2] && rec.a && rec.b && (numeric(rec.a) && numeric(rec.b) ||
        index.teams?.[row[1]]?.[1] && index.teams?.[row[2]]?.[1])) {
      if (!sameTeam(row[1], rec.a) || !sameTeam(row[2], rec.b)) warn('match-pair', id)
    }
  }

  for (const [id, listing] of Object.entries(listings?.matches || {})) {
    const row = events[id]
    if (!active(row) || !Array.isArray(listing) || !['official','guide'].includes(listing[1]) ||
        !inside(kick(row[0])) || revised(id, listing[0])) continue
    counts.listings++
    if (listing[0] !== row[0]) warn('listing-time', id)
    else if (listing[5] && listing[5] !== row[5]) warn('listing-pair', id)
  }

  for (const p of players) {
    const team = index.players?.[p.id]
    if (!team) continue
    for (const f of p.fixtures || []) {
      const time = Date.parse(f.kickoff)
      if (!inside(time) || !current(f) || f.cancelled || f.postponed || f.pending) continue
      counts.players++
      const key = String(f.key || f.source?.match?.(/(?:#|\/match\/)(\d+)$/)?.[1] || '')
      const stamp = new Date(time + 9 * hour).toISOString().slice(0,16)
      const day = stamp.slice(0,10)
      if (key && (revised(key, stamp) || events[key]?.[4])) continue
      if (homeRange(time) && home.players && home.players[p.id] !== team) warn('home-player', p.id)
      const candidates = rows.filter(([,r]) => r.slice(1,3).includes(team) && r[0].startsWith(day))
      if (!key && index.history?.some(([id, t]) => t === stamp && revised(id, t) &&
          events[id]?.slice(1,3).includes(team))) continue
      const match = key && active(events[key]) ? events[key] :
        candidates.length === 1 ? candidates[0][1] : null
      if (match) {
        if (key && !events[key] && candidates.length === 1 && direct(match[6]) &&
            direct(match[6]) !== key && kick(match[0]) === time) warn('player-fixture', p.id)
        if (kick(match[0]) !== time) warn('player-time', p.id)
        if (!match.slice(1,3).includes(team)) warn('player-team', p.id)
      } else if (!candidates.length && !Object.values(events).some(r =>
        r[4] && r.slice(1,3).includes(team) && r[0].startsWith(day))) warn('player-missing', p.id)
      const live = key && lineups?.[key]
      if (current(live) && live.t && kick(live.t) !== time) warn('player-match-time', p.id)
      // A synthetic subscription has no numeric ID. Never join on time alone.
      if (!key && match && f.opponent) {
        const hits = Object.values(lineups || {}).filter(r => current(r) && r.t?.startsWith(day) &&
          r.names?.includes(f.opponent) && (sameTeam(team, r.a) || sameTeam(team, r.b)))
        if (hits.length === 1 && kick(hits[0].t) !== time) warn('player-match-time', p.id)
      }
    }
  }
  return {counts, issues: [...issues]}
}

function read(file) {
  const src = path.join(__dirname, '..', file)
  if (!fs.existsSync(src)) return
  try {
    return JSON.parse(fs.readFileSync(src, 'utf8'))
  } catch {
    // Never dump the offending input into the workflow log.
    console.log('::warning::72h schedule check skipped unreadable ' + file)
  }
}

if (require.main === module) {
  const {counts, issues} = audit({
    index: read('teams/data41/subscriptions/index.json'),
    home: read('teams/data41/subscriptions/home.json'),
    lineups: read('pulse/lineups.json'),
    listings: read('watch/listings.json'),
    players: ['overseas','coverage'].flatMap(name => read('players/' + name + '.json')?.players || [])
  })
  console.log('72h schedule check', JSON.stringify(counts), 'warnings=' + issues.length)
  const totals = {}
  for (const item of issues) {
    const kind = item.split('/')[0]
    totals[kind] = (totals[kind] || 0) + 1
  }
  if (issues.length) console.log('::warning::72h schedule differences ' + JSON.stringify(totals))
}
module.exports = {audit}
