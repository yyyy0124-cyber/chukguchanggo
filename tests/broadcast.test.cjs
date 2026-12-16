const test=require('node:test'),assert=require('node:assert/strict')
const api=require('../pulse/broadcast.js')
const rules=require('../watch/listings.json')
const at=s=>Date.parse(s+':00+09:00')
const event=(t,code='55',state='')=>[t,'a','b',code,state,'홈 vs 원정','/live/']
const make=events=>({events,leagues:{55:'세리에 A'},players:{x:'a',y:'a'}})
test('Korean overnight block includes both sides of midnight and excludes 10am',()=>{
 const start=at('2026-12-31T18:00'),end=at('2027-01-01T10:00')
 for(const now of [start,start+6*3600000,end-1])assert.deepEqual(api.period('night',now),[start,end])
 assert.equal(api.period('night',end)[0],end+8*3600000)
 assert.equal(api.valid('2026-02-29'),false)
 const d=make({a:event('2026-12-31T17:59'),b:event('2026-12-31T18:00'),c:event('2027-01-01T09:59'),f:event('2027-01-01T10:00')})
 const guide=api.compile(d,rules,[])
 assert.deepEqual(api.select(d,guide,{view:'night'},start).map(g=>g.id),['b','c'])
 assert.deepEqual(api.select(d,guide,{view:'today'},end).map(g=>g.id),['c','f'])
})
test('Official and guide listings require exact fixture and time. Suspended games are excluded.',()=>{
 const d=make({5749790:event('2026-12-20T02:00'),5749791:event('2026-12-20T05:15'),6532340:event('2026-12-17T05:00','133'),bad:event('2026-12-17T05:00','133','postponed'),later:event('2027-09-20T02:00'),cup:event('2026-12-17T05:00','138')})
 const guide=api.compile(d,rules,[])
 assert.equal(guide.get('5749790').type,'official')
 assert.equal(guide.get('5749791').type,'league')
 assert.equal(guide.get('6532340').type,'guide')
 assert.equal(guide.get('later').type,'unknown')
 assert.equal(guide.get('cup').type,'unknown')
 assert.equal(guide.has('bad'),false)
 const f={view:'week',provider:'spotv',type:'official',mine:true,clubs:new Set(['b']),leagues:[]}
 assert.equal(api.select(d,guide,f,at('2026-12-16T10:00')).length,1)
})
test('One match for two team-mates. A mismatched opponent or an unofficial site cannot confirm it.',()=>{
 const t='2026-12-16T21:00',d=make({k:event(t,'cup')})
 const fixture={kickoff:t+':00+09:00',opponent:'원정',broadcast:{name:'SPOTV NOW',url:'https://www.spotv.net/news/',type:'official'}}
 const players=['x','y'].map(id=>({id,name:id,fixtures:[fixture]}))
 const guide=api.compile(d,rules,players)
 assert.equal(guide.size,1)
 assert.equal(guide.get('k').type,'official')
 assert.deepEqual(guide.get('k').names,['x','y'])
 fixture.opponent='다른 팀'
 assert.equal(api.compile(d,rules,players).get('k').type,'unknown')
 for(const u of ['https://spotv.net.example.org','javascript:alert(1)','https://evil.example/'])assert.equal(api.evidence('official','spotv',u),undefined)
})
test('Cup listings are estimates and expire on a time change without inheriting league rights',()=>{
 const d=make({6532337:event('2026-12-18T05:00','133'),6532338:event('2026-12-16T05:00','133'),invalid:event('2026-12-19T99:99')})
 const guide=api.compile(d,rules,[])
 assert.deepEqual([...guide.values()].map(g=>g.type),['guide','guide'])
 d.events['6532337'][0]='2026-12-18T05:30'
 assert.equal(api.compile(d,rules,[]).get('6532337').type,'unknown')
})
