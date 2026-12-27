'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const tv=require('../pulse/broadcast.js'),rest=require('../watch/rest107.js')
const {merge,serialize}=require('../_editorial/broadcast.cjs')
const {schedule,importListings,sources,reviewWindow}=require('../_editorial/broadcast107.cjs')
const now=tv.kick('2026-12-30T09:00'),t='2027-01-01T00:15',pair='킬마녹 vs 레인저스'
const event=[t,'1','','cup','',pair,'/match/']
const data={players:{a:'1',b:'2'},leagues:{},events:{k:event}}
const rules={checked:'2026-12-29',competitions:[],matches:{k:[t,'guide','coupang','https://www.my-team-calendar.com/','2026-12-29T11:00',pair]}}
test('Verified player-to-provider ID migrations keep the same listing, source links, review and change history without a new fetch',()=>{
 const calendar={...data,aliases:{pold:'123'},events:{123:event}}
 const original={...rules,matches:{pold:[t,'official','spotv',sources.spottable,'2026-12-29T12:00',pair,'paid']},
  streams:{pold:[t,pair,'spotv','https://www.spotvnow.co.kr/live/123']},
  airtimes:{pold:[t,pair,'spotv','2027-01-01T00:05']},
  reviews:{pold:{t,title:pair,checked:'2026-12-29T12:00',window:24,providers:['spotv'],status:'matched'}}}
 original.changes={pold:tv.transition(rules.matches.k,original.matches.pold)}
 const before=JSON.stringify(original)
 const migrated=importListings(calendar,original,[],now)
 assert.equal(before,JSON.stringify(original))
 for(const field of ['matches','streams','airtimes','changes','reviews'])assert.deepEqual(migrated[field],{123:original[field].pold})
 assert.equal(importListings(calendar,migrated,[],now),migrated)
 assert.equal(tv.streamFor(migrated,'123',migrated.matches[123]).direct,true)
 assert.deepEqual(merge(calendar,original,[],now),migrated)
})
test('A different kickoff, reversed pairing, cancellation or absent alias is not a migration; an older guide cannot replace official proof',()=>{
 const original={...rules,matches:{pold:rules.matches.k}}
 const aliases={pold:'123'}
 for(const [i,value] of [[0,'2027-01-01T00:30'],[5,'레인저스 vs 킬마녹'],[4,'cancelled']]){
  const moved=event.slice();moved[i]=value
  assert.equal(importListings({...data,aliases,events:{123:moved}},original,[],now),original)
 }
 assert.equal(importListings({...data,events:{123:event}},original,[],now),original)
 const official=[t,'official','spotv',sources.spottable,'2026-12-29T10:00',pair]
 const migrated=importListings({...data,aliases,events:{123:event}},{...rules,matches:{...original.matches,123:official}},[],now)
 assert.deepEqual(migrated.matches,{123:official})
})
function nuxt(field,rows){
 const values=[]
 function pack(value){
  const n=values.length
  values.push(value)
  if(Array.isArray(value))values[n]=value.map(pack)
  else if(value&&typeof value==='object')values[n]=Object.fromEntries(Object.entries(value).map(([k,v])=>[k,pack(v)]))
  return n
 }
 pack({[field]:rows})
 return '<script data-nuxt-data="nuxt-app" type="application/json">'+JSON.stringify(values)+'</script>'
}
const live={action:{type:'reserve',id:7,liveBeginDate:'2026-12-31 23:55'},beginDate:t.replace('T',' '),
 homeEntryName:'킬마녹 FC',awayEntryName:'레인저스 FC',liveStatus:0,isFreeLive:true}
const read=(row=live)=>schedule('spottable',nuxt('simpleSchedules',[row]))
const compile=r=>tv.compile(data,r,[]).get('k')
test('Only a reserved broadcast confirms access. Replay, cancelled and unrelated shows are not listings.',()=>{
 assert.equal(read().length,1)
 assert.deepEqual(read({...live,action:{type:'replay'}}),[])
 assert.deepEqual(read({...live,cancelReason:'취소'}),[])
 assert.throws(()=>schedule('spottable','<html>unavailable</html>'))
 const row={status:0,gameDesc:{typeName:'축구',beginDate:t,homeNameShort:'킬마녹',awayNameShort:'레인저스'}}
 const home=schedule('spotv',nuxt('upcomingLives',[row,{...row,status:2}]))
 assert.equal(home.length,1)
 assert.equal(home[0].free,false)
 const item={pgmNm:'LIVE 축구',pgmEpinoNm:pair,chnNm:'tvN SPORTS',bdFgNm:'본',bdStrDtm:tv.kick(t)/1000}
 const json={props:{pageProps:{fallback:{section:{data:{schePgmList:[item,{...item,bdFgNm:'재'},{...item,pgmNm:'프로농구'}]}}}}}}
 const week=schedule('tvn','<script id="__NEXT_DATA__" type="application/json">'+JSON.stringify(json)+'</script>')
 assert.equal(week.length,1);assert.equal(week[0].t,t);assert.equal(week[0].free,false)
})
test('A guide becomes official and retains broadcast start, player filters and access.',()=>{
 const next=JSON.parse(serialize(importListings(data,rules,read(),now)))
 assert.match(compile(next).notice,/예상 → 중계 확정/)
 assert.equal(compile(next).airtime,'2026-12-31T23:55')
 const count=player=>tv.select(data,tv.compile(data,next,[]),{view:'week',type:'free',player},now).length
 assert.equal(count('a'),1);assert.equal(count('b'),0)
 assert.equal(importListings(data,next,read(),now+60000),next)
 assert.equal(importListings(data,next,[],now+60000),next)
 const altered=importListings(data,next,read({...live,isFreeLive:false,action:{...live.action,liveBeginDate:t}}),now+60000)
 assert.ok(compile(altered).notice.includes('방송 시작 12/31 23:55 → 01/01 00:15'))
 assert.equal(compile(altered).access,undefined)
 assert.equal(compile(altered).airtime,t)
})
test('Reject ambiguous, reversed, moved and withdrawn games. Concurrent channels are not replacements.',()=>{
 for(const events of [{k:event,b:event.slice()},{k:[t,'1','','cup','','레인저스 vs 킬마녹']},{k:['2027-01-01T00:30',...event.slice(1)]}]){
  assert.equal(importListings({...data,events},rules,read(),now),rules)
 }
 for(const type of ['withdrawn','official']){
  const prev={...rules,matches:{k:[t,type,'tvn',sources.tvn,'2026-12-29T13:00',pair]}}
  assert.equal(importListings(data,prev,read(),now),prev)
 }
})
test('Verified channel and kickoff corrections show before and after',()=>{
 const prev={...rules,matches:{k:['2027-01-01T00:05','official','spotv',sources.spotv,'2026-12-29T13:00',pair]}}
 const next=merge(data,prev,[['k',t,'official','tvn',sources.tvn,'2026-12-30T08:00',pair]],now)
 assert.ok(compile(next).notice.includes('00:05 → 01/01 00:15'))
 assert.match(compile(next).notice,/SPOTV NOW → tvN SPORTS/)
})
test('Wake times cross years in Korea and calendar events skip past alarms',()=>{
 const times=rest.plan(tv.kick(t),420,30)
 assert.equal(rest.kst(times.bed),'2026-12-31T16:45')
 assert.equal(rest.kst(times.wake),'2026-12-31T23:45')
 const ics=rest.calendar('k',times,now)
 assert.equal(ics.match(/BEGIN:VEVENT/g).length,2)
 assert.ok(ics.includes('DTSTART:20261231T144500Z'))
 assert.equal(rest.calendar('k',times,times.bed).match(/BEGIN:VEVENT/g).length,1)
 assert.equal(rest.plan(tv.kick(t),-1,60),null)
})
const hour=3600000, before=h=>tv.kick(t)-h*hour
const full={spottable:['2026-12-01','2027-01-01'],tvn:['2026-12-31','2027-01-02']}
test('A new KST window rechecks an unchanged listing despite the normal six-hour cooldown',()=>{
 for(const [left,w] of [[25,undefined],[24,24],[6.1,24],[6,6],[1.1,6],[1,1],[0,undefined],[-1,undefined]]){
  assert.equal(reviewWindow(t,before(left)),w)
 }
 let current=rules
 for(const h of [24,6,1]){
  current=importListings(data,current,read(),before(h),full)
  const review=current.reviews.k
  assert.equal(review.status,'matched')
  assert.equal(review.window,h)
  assert.equal(current.matches.k[4],review.checked)
  assert.equal(tv.kick(review.checked),before(h))
  assert.deepEqual(JSON.parse(serialize(current)),current)
  assert.equal(importListings(data,current,read(),before(h)+60000,full),current)
 }
 assert.equal(importListings(data,current,[],before(0),full).reviews,undefined)
})
test('Missing, incomplete and out-of-range tables do not cancel or downgrade a broadcast',()=>{
 const prev=importListings(data,rules,read(),before(24),full)
 for(const [coverage,status] of [[{},'unavailable'],[{tvn:['2026-12-20','2026-12-28']},'unavailable'],
   [{tvn:full.tvn},'partial'],[full,'not_found']]){
  const next=importListings(data,prev,[],before(6),coverage)
  assert.equal(next.reviews.k.status,status)
  assert.equal(next.matches.k,prev.matches.k)
  assert.equal(compile(next).type,'official')
  assert.equal(importListings(data,next,[],before(5),coverage),next)
 }
 const absent=importListings(data,rules,[],before(24),full)
 assert.equal(absent.matches.k[1],'guide')
 assert.equal(absent.reviews.k.status,'not_found')
 const moved={...data,events:{k:['2027-01-01T00:30',...event.slice(1)]}}
 assert.equal(merge(moved,absent,[],before(1)).reviews,undefined)
 const recovered=importListings(data,absent,read(),before(20),full)
 assert.equal(recovered.reviews.k.status,'matched')
 assert.equal(compile(recovered).type,'official')
})
test('Only provider-backed manual non-coverage is unlisted. Unrelated hits and duplicate fixtures stay unresolved',()=>{
 const record=['k',t,'unlisted','spotv',sources.spottable,'2026-12-31T00:15',pair]
 const prev=merge(data,rules,[record],before(6))
 const next=importListings(data,prev,read(),before(1),full)
 assert.equal(next.matches.k[1],'unlisted')
 assert.throws(()=>merge(data,rules,[[...record.slice(0,4),'https://www.my-team-calendar.com/',...record.slice(5)]],before(6)))
 const ambiguous=importListings({...data,events:{k:event,j:event.slice()}},rules,read(),before(24),full)
 assert.equal(ambiguous.reviews.k.status,'partial')
 assert.equal(ambiguous.matches.k[1],'guide')
})
test('Determine published dates from the full schedule, including non-live entries',()=>{
 const coverage={}
 const records=schedule('spottable',nuxt('simpleSchedules',[live,{...live,action:null,beginDate:'2026-12-23 09:00'}]),coverage)
 assert.equal(records.length,1)
 assert.deepEqual(coverage.spottable,['2026-12-23','2027-01-01'])
 const empty={}
 schedule('spottable',nuxt('simpleSchedules',[]),empty)
 assert.deepEqual(empty,{})
})
