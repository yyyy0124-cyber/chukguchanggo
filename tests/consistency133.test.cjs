const test = require('node:test')
const assert = require('node:assert/strict')
const {audit} = require('../_editorial/consistency133.cjs')
const now = Date.parse('2026-12-26T15:00:00+09:00')
const t = '2026-12-29T05:45'
const late = '2026-12-29T06:45'
const pair = 'FC 포르투 vs CD 나시오날'

function sample() {
  const teams = {'9773':['FC 포르투'], '10214':['CD 나시오날'], '1':['C','c'], '2':['D','d']}
  const players = {hwang:'9773',song:'10214'}
  const events = {
    ph:[t,'9773','','Liga','',pair,'/match/?player=hwang&date=2026-12-29'],
    ps:[t,'10214','','Liga','',pair,'/match/?player=song&date=2026-12-29'],
    123:[t,'1','2','Liga','','C vs D','/match/?fixture=123']
  }
  return {
    index: {events,players,teams},
    home: structuredClone({events,players,day:'2026-12-26'}),
    lineups: {
      5887722: {t,names:pair.split(' vs '),a:'9773',b:'10214',state:'pre',kr:[]},
      123: {t,names:['C','D'],a:'c',b:'d'},
      _meta:{discovered:'2026-12-26T12:00+09:00',extra:{5887722:[t,'9773','10214']}}
    },
    players: Object.keys(players).map((id,k) => ({
      id, fixtures:[{kickoff:t + ':00+09:00', opponent:pair.split(' vs ')[1-k], lineup:null}]
    })),
    listings: {matches: {ps:[t,'guide','provider','','',pair]}}
  }
}

test('Porto calendar aliases remain one match alongside another match at the same time', () => {
  assert.deepEqual(audit(sample(),now), {
    counts: {calendar:2, home:3, matches:2, listings:1, players:2}, issues:[]
  })
})

test('Home, direct links, player schedules and broadcast times are checked independently', () => {
  const data = sample()
  delete data.home.events.ps
  data.home.events.ph[0] = late
  data.lineups[123].t = late
  data.index.events[123][6] = '/match/?fixture=456'
  data.players[0].fixtures[0].kickoff = late + ':00+09:00'
  data.listings.matches.ps[0] = late
  const issues = audit(data,now).issues
  for (const item of ['home-missing/ps','home-time/ph','match-time/123','fixture-link/123',
                      'player-time/hwang','listing-time/ps']) assert.ok(issues.includes(item),item)
  assert.ok(!issues.includes('player-time/song'))
})

test('Player-only pairs still detect a delayed live record and a dropped subscription', () => {
  const data = sample()
  data.lineups[5887722].t = late
  delete data.index.events.ps
  const issues = audit(data,now).issues
  assert.ok(issues.includes('player-match-time/hwang'))
  assert.ok(issues.includes('calendar-missing/ps'))
  assert.ok(issues.includes('player-missing/song'))
})

test('Only an already discovered and tracked game inside the feed window must exist', () => {
  const data = sample()
  delete data.lineups[5887722]
  assert.deepEqual(audit(data,now).issues, ['match-missing/5887722'])
  data.lineups._meta.discovered = '2026-12-26T05:44+09:00'
  assert.deepEqual(audit(data,now).issues, [])
  delete data.lineups
  delete data.listings
  data.home = {events:{},day:'2026-12-18'}
  assert.deepEqual(audit(data,now).issues, [])
})

test('Pending fixtures, old confirmations after a reschedule and the end of 72 hours are excluded', () => {
  const data = sample()
  data.index.events.ph[4] = 'pending'
  data.home.events.ph[4] = 'pending'
  data.index.history = [['ps',late,'',t,'']]
  data.listings.matches.ps[0] = late
  data.index.events[123][0] = data.home.events[123][0] = data.lineups[123].t = '2026-12-29T15:00'
  data.lineups[123].a = 'd'
  const result = audit(data,now)
  assert.equal(result.counts.calendar,1)
  assert.deepEqual(result.issues, [])
})

test('Check player and match IDs even if kick-off times agree', () => {
  const data = sample()
  data.index.players.third = data.home.players.third = '1'
  data.players.push({id:'third',fixtures:[{key:321,kickoff:t + ':00+09:00'}]})
  data.lineups[123].u = '/matches/fixture#456'
  assert.deepEqual(audit(data,now).issues.sort(), ['match-link/123', 'player-fixture/third'])
})

test('An explicit cancellation or date change is not evidence of a missing fixture', () => {
  const data = sample()
  data.players[0].fixtures[0].kickoff = '2026-12-28T22:00:00+09:00'
  data.index.history = [['ph','2026-12-28T22:00','',t,'']]
  data.players[1].fixtures[0].status = 'cancelled'
  data.players[1].fixtures[0].kickoff = late + ':00+09:00'
  assert.deepEqual(audit(data,now).issues, [])
})
