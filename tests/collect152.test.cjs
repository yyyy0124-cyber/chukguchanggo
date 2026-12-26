'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const tv=require('../pulse/broadcast.js')
const {merge,serialize}=require('../_editorial/broadcast.cjs')
const {sources,apple,appleDetail,kbs}=require('../_editorial/schedule152.cjs')
const {schedule,collect,importListings}=require('../_editorial/broadcast107.cjs')
const rules={checked:'2027-02-21',matches:{},competitions:[]}
const time='2027-02-22T09:00',now=tv.kick(time)-3600000
const league='MLS',title='LAFC vs 샌디에이고 FC',full='로스앤젤레스 FC 대 샌디에이고 FC'
const data={events:{one:[time,'1','2',league,'',title]},players:{},leagues:{}}
const gid='umc.cse.examplefixture123',url='https://tv.apple.com/kr/sporting-event/fixture/'+gid
const decorated=url+'?ctx_brand=tvs.sbd.7000%2Ctvs.sbd.4000'
const badge={$kind:'FormattedDatetime',isoDatetime:'2027-02-22T00:00:00.000Z',formatDatetimeIntent:{timestamp:tv.kick(time)}}
const item={type:'SportingEvent',$kind:'SportingEventLockup',id:gid,ariaLabel:full,broadcastState:'upcoming',badge,
 contextAction:{title:full,url:decorated},
 segue:{url:decorated,destination:{storefront:'kr',$kind:'SportingEventPageIntent',id:gid}}}
const page=section=>'<script type="application/json" id="serialized-server-data">'+JSON.stringify({data:[{data:section}]})+'</script>'
const table=(items=[item],options={})=>page({canonicalURL:sources.apple,channel:{id:'tvs.sbd.7000'},
 shelves:[{$type:'gameScheduleLockup',items}],upsellOffer:{ctaCopy:'무료 체험 수락'},...options})
const detail=(options={})=>page({canonicalURL:url,seoData:{pageTitle:full+' - MLS 라이브 시청'},shelves:[{$type:'CanonicalHeader',items:[{type:'SportingEvent',primaryMetadata:['MLS'],badge,...options}]}]})
const load=async key=>{if(key===sources.apple)return table();if(key===url)return detail();throw Error('offline')}
const wrapped=o=>JSON.parse(serialize(o))
const info=(r,book=data)=>tv.compile(book,r,[]).get('one')
test('Apple TV KR pairs a Korean MLS fixture and its event page; a trial is not a fee label',async()=>{
 const {records}=await collect(rules,now,load,data)
 assert.equal(records.length,1)
 assert.equal(records[0].t,time)
 const updated=wrapped(importListings(data,rules,records,now,{}))
 assert.equal(info(updated).id,'apple')
 assert.equal(info(updated).target,url)
 assert.equal(info(updated).direct,true)
 assert.equal(info(updated).access,undefined)
 assert.deepEqual(updated.reviews.one.providers,['apple'])
 const outage=await collect(updated,now+60000,async()=>{throw Error('outage')},data)
 assert.equal(importListings(data,updated,outage.records,now+60000),updated)
 assert.equal((await collect(rules,now,async key=>key===url?detail({primaryMetadata:['other']}):load(key),data)).records.length,0)
 assert.equal(appleDetail(detail().replace(full,'다른 구단'),records[0]),false)
 assert.equal(appleDetail(detail({badge:{...badge,isoDatetime:'2027-02-23T00:00:00.000Z'}}),records[0]),false)
})
test('No Apple signal for finals, wrong leagues or countries, link mismatches, unsafe links or ambiguous fixtures',async()=>{
 assert.throws(()=>apple(table([item],{channel:{id:'other'}})))
 for(const patch of [{broadcastState:'finished'},{$kind:'SportsExtrasLockup'},{badge:{...badge,isoDatetime:'2027-02-22T01:00:00.000Z'}},
  {segue:{...item.segue,destination:{...item.segue.destination,storefront:'us'}}},
  {ariaLabel:'LA 갤럭시 대 샌디에이고 FC'}])assert.deepEqual(apple(table([{...item,...patch}])),[])
 for(const u of [url+'?redirect=other',url+'/more',url.replace('tv.apple.com','tv.apple.com.example'),url.replace(gid,'different')]){
  const modified={...item,segue:{...item.segue,url:u},contextAction:{...item.contextAction,url:u}}
  assert.deepEqual(apple(table([modified])),[])
 }
 for(const e of [[time,'1','2','cup','',title],[time,'1','2','MLS','','LA 갤럭시 vs 샌디에이고 FC'],
  [time,'1','2','MLS','','샌디에이고 FC vs LAFC'],['2027-02-22T09:05','1','2','MLS','',title]]){
  assert.equal((await collect(rules,now,load,{events:{one:e}})).records.length,0)
 }
 const two={events:{one:data.events.one,two:data.events.one.slice()}}
 assert.equal((await collect(rules,now,load,two)).records.length,0)
 assert.equal((await collect(rules,now+3600000,load,data)).records.length,0)
})
const entry={channel_code:'11',local_station_code:'00',media_code:'01',media_code_name:'TV',rerun_classification:'본방',
 program_title:'생중계 K리그1',program_subtitle:'수원 FC 대 서울 FC',program_planned_date:'20270221',program_planned_start_time:'24500000'}
function schedulePage(row){
 const value=JSON.stringify(JSON.stringify([{local_station_code:'00',channel_code:'11',schedules:[null,row]}])).slice(1,-1)
 return '<script>var channelinfoListJson = JSON.parse(\''+value+'\');</script>'
}
test('KBS network days over 24:00 use the next calendar date, with a live programme and exact ordered clubs',()=>{
 const book={events:{one:['2027-02-22T01:00','1','2','9080','','수원 FC vs 서울 FC']}}
 const add=row=>importListings(book,rules,kbs(schedulePage(row)),tv.kick('2027-02-21T22:00'))
 const r=add(entry)
 assert.equal(info(r,book).id,'kbs')
 assert.equal(info(r,book).access,undefined)
 assert.equal(info(r,book).direct,undefined)
 assert.equal(info(r,book).airtime,'2027-02-22T00:50')
 for(const patch of [{rerun_classification:'재방'},{program_title:'K리그1'},{program_title:'생중계 K리그2'},
   {program_title:'생중계 K리그1 하이라이트'},{program_planned_start_time:'25400000'}, {local_station_code:'01'},
   {program_subtitle:'서울 FC 대 수원 FC'},{program_subtitle:'수원 FC 대 서울 FC 중계 취소'}])
   assert.equal(add({...entry,...patch}),rules)
 assert.throws(()=>kbs("<script>var channelinfoListJson = JSON.parse(process.exit());</script>"))
})
function nuxt(group,rows){
 const table=[]
 function store(v){
  const i=table.push(v)-1
  if(v&&typeof v==='object')table[i]=Array.isArray(v)?v.map(store):
   Object.fromEntries(Object.entries(v).map(([key,x])=>[key,store(x)]))
  return i
 }
 store({[group]:rows})
 return '<script data-nuxt-data="nuxt-app" type="application/json">'+JSON.stringify(table)+'</script>'
}
test('Only an actual SPOTV NOW live entry can fill a late official listing; an internal ID is not a player URL',()=>{
 const book={events:{one:[time,'1','2','스코틀랜드 프리미어십','','킬마녹 vs 레인저스']}}
 const live={id:17,type:'live',gameId:84,status:1,isFree:false,
  gameDesc:{typeName:'축구',id:84,beginDate:time,homeNameShort:'킬마녹',awayNameShort:'레인저스'}}
 const records=schedule('spotv',nuxt('currentLives',[live]))
 const during=tv.kick(time)+300000
 const got=importListings(book,rules,records,during)
 assert.equal(info(got,book).type,'official')
 assert.equal(info(got,book).direct,undefined)
 assert.equal(info(got,book).access,undefined)
 assert.equal(importListings(book,rules,records,now),rules)
 assert.equal(importListings(book,rules,records,tv.kick(time)+10800000),rules)
 assert.throws(()=>merge(book,rules,[['one',...got.matches.one]],during))
 for(const patch of [{gameId:12},{type:'vod'},{status:0},{status:2}]){
  assert.deepEqual(schedule('spotv',nuxt('currentLives',[{...live,...patch}])),[])
 }
 const reserved={beginDate:time,homeEntryName:'킬마녹 FC',awayEntryName:'레인저스 FC',liveStatus:0,
  action:{type:'reserve',id:17,liveBeginDate:'2027-02-22T08:50',url:'https://www.spotvnow.co.kr/live/sample'}}
 const table=row=>schedule('spottable',nuxt('simpleSchedules',[row]))
 assert.equal(importListings(book,rules,table(reserved),during),rules)
 const early=importListings(book,rules,table({...reserved,isFreeLive:true}),now)
 const fallback=schedule('spotv',nuxt('upcomingLives',[{status:0,gameDesc:live.gameDesc}]))
 const partial=importListings(book,early,fallback,now+60000)
 assert.equal(info(partial,book).airtime,'2027-02-22T08:50')
 assert.equal(info(partial,book).access,'free')
 assert.equal(info(partial,book).target,reserved.action.url)
 assert.equal(info(importListings(book,partial,records,during),book).access,undefined)
 const updated=importListings(book,rules,table({...reserved,liveStatus:1,action:{...reserved.action,type:'live'}}),during)
 assert.equal(info(updated,book).target,reserved.action.url)
 const later=importListings(book,updated,records,during+60000)
 assert.equal(info(later,book).airtime,'2027-02-22T08:50')
 assert.equal(info(later,book).target,reserved.action.url)
})
