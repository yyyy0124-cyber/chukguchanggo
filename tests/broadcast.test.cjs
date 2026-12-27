const test=require('node:test'),assert=require('node:assert/strict')
const api=require('../pulse/broadcast.js')
// Keep the examples fixed as the daily listings roll forward.
const rules={checked:'2026-12-16',competitions:[[['55'],'spotv','2026-08-01','2027-06-30','https://www.spotvnow.co.kr/football/']],matches:{}}
for(const [key,t] of Object.entries({5749790:'20T02:00',5749791:'20T04:45',6532337:'18T05:00',6532338:'16T05:00',6532340:'17T05:00'})){
 const source=key.startsWith('57')?['official','spotv','https://www.spotvnow.co.kr/football/']:['guide','coupang','https://www.my-team-calendar.com/league/efl-cup']
 rules.matches[key]=['2026-12-'+t,...source,'2026-12-16T10:35','홈 vs 원정']
}
const at=s=>Date.parse(s+':00+09:00')
const event=(t,code='55',state='')=>[t,'a','b',code,state,'홈 vs 원정','/live/']
const make=events=>({events,leagues:{55:'세리에 A'},players:{x:'a',y:'a'}})
test('Korean overnight block includes both sides of midnight and excludes 06:00',()=>{
 const start=at('2026-12-31T18:00'),end=at('2027-01-01T06:00')
 for(const now of [start,start+6*3600000,end-1])assert.deepEqual(api.period('night',now),[start,end])
 assert.equal(api.period('night',end)[0],end+12*3600000)
 for(const now of [end,end+3*3600000,end+17*3600000]){
  assert.deepEqual(api.period('lastnight',now),[start,end])
  assert.deepEqual(api.period('night',now),[start+86400000,end+86400000])
 }
 assert.equal(api.valid('2026-02-29'),false)
 const d=make({a:event('2026-12-31T17:59'),b:event('2026-12-31T18:00'),c:event('2027-01-01T05:59'),f:event('2027-01-01T06:00')})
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
test('A second provider matches only a unique kickoff and ordered pairing',()=>{
 const t='2026-12-18T05:00',d=make({internal:event(t)})
 assert.equal(api.resolve(d,'other',t,'홈 vs 원정'),'internal')
 assert.equal(api.resolve(d,'other',t,'원정 vs 홈','x'),undefined)
 assert.equal(api.resolve(d,'other','2026-12-18T05:15','홈 vs 원정'),undefined)
 d.events.duplicate=event(t)
 assert.equal(api.resolve(d,null,t,'홈 vs 원정'),undefined)
 assert.equal(api.resolve(d,'internal',t,'홈 vs 원정'),'internal')
})
test('Withdrawals take priority over previous player evidence and competition rights',()=>{
 const t='2026-12-20T02:00',d=make({k:event(t)})
 const broadcast={type:'official',name:'SPOTV NOW',url:'https://www.spotv.net/news/'}
 const player={id:'x',name:'홍',fixtures:[{key:'k',kickoff:t+':00+09:00',broadcast}]}
 const info=api.compile(d,{...rules,matches:{k:[t,'withdrawn']}},[player]).get('k')
 assert.equal(api.description(info),'중계 편성 취소')
 assert.equal(info.target,undefined)
 d.events.k[4]='cancelled'
 assert.equal(api.compile(d,rules,[player]).has('k'),false)
})
test('Countdown rolls over at kickoff without announcing a live result',()=>{
 const now=at('2026-12-31T23:59')
 assert.equal(api.countdown(now+86401000,now),'시작까지 1일 00:00:01')
 assert.equal(api.countdown(now+1,now),'시작까지 00:00:01')
 for(const t of [now,now-1,NaN])assert.equal(api.countdown(t,now),'')
})
test('Match evidence is bound to the ordered pair and its own KST check, independent of league checks',()=>{
 const key='5749790',d=make({[key]:event('2026-12-20T02:00')})
 const lookup=()=>api.compile(d,rules,[]).get(key)
 assert.equal(api.proof(lookup()),'SPOTV NOW')
 assert.equal(lookup().checked,'2026-12-16T10:35')
 d.events[key][5]='원정 vs 홈'
 assert.equal(lookup().type,'league')
 assert.equal(api.proof(lookup()),'SPOTV NOW')
 assert.equal(lookup().checked,'2026-12-16')
 for(const t of ['2026-02-29','2026-12-16T24:30','2026-12-16T23:65','2026-12-16T12:34Z',null])assert.equal(api.stamp(t),false)
})
test('A more recent matching source breaks ties but a guide cannot displace an official source',()=>{
 const key='5749790',t='2026-12-20T02:00',d=make({[key]:event(t)})
 const f={key,opponent:'원정',checked:'2026-12-17',kickoff:t+':00+09:00',broadcast:{type:'guide',name:'티빙',url:'https://www.tving.com/live/schedule'}}
 const lookup=()=>api.compile(d,rules,[{id:'x',fixtures:[f]}]).get(key)
 assert.equal(lookup().id,'spotv')
 f.broadcast.type='official'
 assert.equal(lookup().id,'tving')
 f.opponent='다른 팀'
 assert.equal(lookup().id,'spotv')
 assert.equal(api.evidence('official','tving','https://tvnsports.cjenm.com/'),undefined)
})
const editor=require('../_editorial/broadcast.cjs')
test('A board refresh detects a new official provider and never interprets an absent listing as cancellation',()=>{
 const history=new Map(),row=rules.matches['5749790']
 const d=make({k:event(row[0])})
 const refresh=matches=>api.compile(d,api.track(d,{...rules,matches},history),[]).get('k')
 assert.equal(refresh({k:row}).changed,undefined)
 assert.equal(refresh({}).withdrawn,undefined)
 const next=[row[0],'official','tving','https://www.tving.com/live/schedule','2026-12-18T10:30',row[5]]
 assert.equal(refresh({k:next}).changed,next[4])
 assert.equal(refresh({k:next}).changed,next[4])
 assert.equal(refresh({k:[...next.slice(0,3),'https://fake.example/',next[4],next[5]]}).changed,undefined)
})
test('Official access, changed schedule, withdrawal and reinstatement follow the same fixture',()=>{
 const now=at('2026-12-19T23:00'),t='2026-12-20T02:00',d=make({k:event(t)})
 const row=['k',...rules.matches['5749790'],'free']
 let current={...rules,matches:{}}
 const apply=entry=>{current=JSON.parse(editor.serialize(editor.merge(d,current,entry?[entry]:[],now)))}
 const guide=()=>api.compile(d,current,[])
 const count=type=>api.select(d,guide(),{view:'week',type},now).length
 apply(row)
 assert.equal(count('free'),1);assert.equal(count('changed'),0)
 const paid=[...row];paid[7]='paid'
 assert.throws(()=>apply(paid))
 paid[5]='2026-12-18T11:00';apply(paid)
 assert.equal(count('free'),0);assert.equal(count('changed'),1)
 apply()
 assert.match(api.description(guide().get('k')),/편성 변경.*유료/)
 const cancel=paid.slice(0,7);cancel[2]='withdrawn';cancel[5]='2026-12-18T12:00'
 apply(cancel)
 assert.equal(count('withdrawn'),1);assert.equal(count('unknown'),0)
 assert.equal(guide().get('k').target,undefined)
 assert.throws(()=>apply(paid))
 row[5]='2026-12-19T10:00';apply(row)
 assert.equal(count('withdrawn'),0);assert.equal(count('free'),1)
 d.events.k[0]='2026-12-20T03:00'
 assert.equal(count('free'),0);assert.equal(count('changed'),0)
 row[1]=d.events.k[0];row[5]='2026-12-19T10:30';apply(row)
 assert.equal(count('changed'),1)
})
test('Guides and competition rights alone cannot verify free viewing',()=>{
 const row=rules.matches['6532337'].concat('free')
 assert.throws(()=>editor.validate(row,at('2026-12-17T12:00')))
 const d=make({k:event(row[0])})
 assert.equal(api.compile(d,{...rules,matches:{k:row}},[]).get('k').access,undefined)
})
test('Reject shifted times, conflicting identities, future and unofficial checks before writing',()=>{
 const now=at('2026-12-19T23:00'),d=make({k:event('2026-12-20T02:00')})
 const src=['k',...rules.matches['5749790']]
 const current=editor.merge(d,{...rules,matches:{}},[src],now)
 assert.deepEqual(JSON.parse(editor.serialize(current)),current)
 for(const [i,value] of [[1,'2026-12-20T02:01'],[2,'guide'],[4,'https://fake.example'],[5,'2026-12-20T02:00'],[6,'원정 vs 홈']]){
  const row=src.slice()
  row[i]=value
  assert.throws(()=>editor.merge(d,current,[row],now))
 }
 assert.throws(()=>editor.merge(d,current,[src,src],now))
 const empty=editor.merge(d,current,[],now)
 assert.deepEqual(empty,current)
 d.events.k[4]='postponed'
 assert.deepEqual(editor.merge(d,current,[],now).matches,{})
})
test('Upcoming overseas fixtures are first in each review window and a fresh check is skipped',()=>{
 const now=at('2026-12-19T23:00'),d=make({a:event('2026-12-20T01:00'),b:event('2026-12-20T02:00'),c:event('2026-12-21T00:30')})
 d.events.a[1]='c'
 const players=[{id:'x',name:'선수'}]
 const ids=r=>editor.queue(d,r,players,now).review.map(g=>g.id)
 assert.deepEqual(ids(rules),['b','a','c'])
 const row=rules.matches['5749790'].slice()
 row[4]='2026-12-19T22:01'
 assert.deepEqual(ids({...rules,matches:{b:row}}),['a','c'])
})
test('Single-club away fixtures use the declared venue and the exact home opponent',()=>{
 const t='2026-12-19T21:30',d=make({k:[t,'a','','cup','','원정 상대 vs 소속팀','/']})
 const f={venue:'원정',opponent:'원정 상대',kickoff:t+':00+09:00',broadcast:{type:'guide',name:'쿠팡플레이',url:'https://www.chukppa.com/game/'}}
 const result=()=>api.compile(d,rules,[{id:'x',fixtures:[f]}]).get('k').type
 assert.equal(result(),'guide')
 f.venue='홈'
 assert.equal(result(),'unknown')
})
