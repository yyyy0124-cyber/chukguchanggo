const test=require('node:test')
const assert=require('node:assert/strict')
const {project,stamp}=require('../players/dates165.js')
const now=Date.parse('2026-12-27T15:00:00+09:00')
test('Published club fixtures extend the player window without extending the contract',()=>{
 const when='2027-02-06T04:00',future=data(when),p={...player,fixtures:[]}
 future.history=[]
 future.events[21]=row('2027-02-07','pending')
 future.events[22]=row('2027-02-08T03:00')
 future.events[23]=row('2026-12-25T19:00')
 future.clubFixtures=[key,'21','23']
 const {fixtures,waiting}=project(future,p,now)
 assert.deepEqual(fixtures.map(x=>x.kickoff),[when+':00+09:00'])
 assert.deepEqual(waiting.map(x=>[x.date,x.event.state]),[['2027-02-07','pending']])
 assert.equal(fixtures[0].event.clubFixture,true)
 assert.deepEqual(project({...future,playerUntil:{[p.id]:'2027-01-31'}},p,now),{fixtures:[],waiting:[]})
 assert.deepEqual(project({...future,players:{[p.id]:'111'}},p,now),{fixtures:[],waiting:[]})
})
const key='5868201',day='2027-01-17',first=day+'T23:00',changed='2027-01-18T05:00'
const old={key:Number(key),kickoff:first+':00+09:00',homeId:'9906',awayId:'8560',venue:'홈',
 opponent:'레알 소시에다드',source:'https://example.org',lineup:{status:'선발'},broadcast:{name:'방송'}}
const player={id:'lee-kang-in',club:'아틀레티코 마드리드',fixtures:[old]}
const row=(time,state='')=>[time,'9906','8560','87',state,'아틀레티코 마드리드 vs 레알 소시에다드','/match/?fixture='+key,2,'20261227T000000Z']
function data(time,state=''){
 return {players:{[player.id]:'9906'},leagues:{87:'라리가'},events:{[key]:row(time,state)},
  history:[[key,first,'',day,'pending','2026-12-27T11:47+09:00'],[key,day,'pending',time,state,'2026-12-27T14:59+09:00']]}
}
test('Held fixtures do not use the old kickoff or create a midnight game',()=>{
 for(const state of ['pending','tbd','postponed','cancelled']){
  const view=project(data(state==='pending'?day:first,state),player,now)
  assert.equal(view.fixtures.length,0)
  assert.equal(view.waiting.length,1)
  assert.equal(view.waiting[0].event.state,state)
  assert.equal(view.waiting[0].date,day)
  assert.doesNotMatch(stamp(first,state),/23:00/)
 }
 const only=project(data(day),{...player,fixtures:[]},now)
 assert.equal(only.waiting[0].event.state,'tbd')
})
test('A confirmed revision replaces the kickoff, drops stale TV and XI and preserves history and UID',()=>{
 const m=data(changed)
 for(const p of [player,{...player,fixtures:[]},{...player,fixtures:[{...old,key:null}]}]){
  const {fixtures,waiting}=project(m,p,now)
  assert.equal(waiting.length,0)
  assert.equal(fixtures.length,1)
  const [f]=fixtures
  assert.equal(f.key,key)
  assert.equal(f.event.changes.length,2)
  assert.equal(f.kickoff,changed+':00+09:00')
  assert.ok(!f.lineup&&!f.broadcast)
 }
 assert.ok(player.fixtures[0].lineup)
 assert.equal(project(m,player,now).fixtures[0].event.sequence,2)
})
test('Changes cannot be inherited by another player, match, expired contract or ambiguous fixture',()=>{
 const m=data(day,'pending')
 const other={...old,key:700001,opponent:'다른 구단',awayId:'104'}
 const view=project(m,{...player,fixtures:[other,old]},now)
 assert.deepEqual(view.fixtures,[other])
 assert.equal(view.waiting.length,1)
 assert.equal(project(m,{...player,id:'other',fixtures:[]},now).waiting.length,0)
 assert.equal(project(m,{...player,registration:{status:'pending'}},now).waiting.length,0)
 assert.deepEqual(project({...m,playerUntil:{[player.id]:'2027-01-16'}},player,now),{fixtures:[],waiting:[]})
 assert.equal(project({...m,players:{[player.id]:'875'}},player,now).waiting.length,0)
 assert.equal(project({...m,events:{[key]:[day,'9906','101',...m.events[key].slice(3)]}},player,now).waiting.length,0)
 assert.deepEqual(project(undefined,player,now).fixtures,[old])
})
test('A past postponement remains visible in the changes view, an unverified schedule never fabricates a game',()=>{
 const m=data(day,'postponed')
 assert.equal(project(m,player,Date.parse('2027-01-19')).waiting.length,1)
 assert.equal(project({...data(changed),history:[]},{...player,fixtures:[]},now).fixtures.length,0)
 assert.equal(project({...m,events:{[key]:row('broken','pending')}},player,now).waiting.length,0)
})
