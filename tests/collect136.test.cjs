'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const tv=require('../pulse/broadcast.js')
const {serialize}=require('../_editorial/broadcast.cjs')
const {sources,importListings,collect}=require('../_editorial/broadcast107.cjs')
const platform=require('../_editorial/platform136.cjs')

const channel='UCnBht7BrOx-A328KFXgysqQ',id='A_BCDEFg-01',t='2027-01-01T00:00'
const pair='입스위치 vs 브렌트퍼드',now=tv.kick('2026-12-31T13:00')
const rules={checked:'2026-12-31',matches:{},competitions:[]}
const fixture=[t,'1','2','47','',pair,'/match/?game=42']
const data={players:{one:'1'},leagues:{47:'프리미어리그'},events:{42:fixture}}
const initial=payload=>'<script nonce="0">var ytInitialData = '+JSON.stringify(payload)+';</script>'
function index(owner=channel){
 const card={contentId:id,metadata:{lockupMetadataViewModel:{title:{content:'프리미어리그 1R 예고'}}}}
 const contents=[{richItemRenderer:{content:{lockupViewModel:card}}}]
 const tabs=[{tabRenderer:{selected:true,content:{richGridRenderer:{contents}}}}]
 return initial({metadata:{channelMetadataRenderer:{externalId:owner}},contents:{twoColumnBrowseResultsRenderer:{tabs}}})
}
const desc='프리미어리그 중계 일정\n12/31 (목) 오후 11:55 - 입스위치 vs 브렌트포드 (4K)'
function page(text=desc,owner=channel,pub='2026. 12. 30.'){
 const navigationEndpoint={browseEndpoint:{browseId:owner}}
 const contents=[{videoPrimaryInfoRenderer:{dateText:{simpleText:pub}}},
  {videoSecondaryInfoRenderer:{owner:{videoOwnerRenderer:{navigationEndpoint}},attributedDescription:{content:text}}}]
 return initial({currentVideoEndpoint:{watchEndpoint:{videoId:id}},contents:{twoColumnWatchNextResults:{results:{results:{contents}}}}})
}
function bands(item={},name='프리미어리그 생중계'){
 const entry={code:'C12345',type:'SPOT',broadcastStartTime:20261231235000,title:pair,...item}
 const bands=[{bandType:'LIVE_ONAIR',bandName:name,items:[entry]}]
 const queries=[{state:{data:{data:{bands}}}}]
 const line='6:'+JSON.stringify(['$',null,null,{state:{queries}}])+'\n'
 return [line.slice(0,35),line.slice(35)].map(s=>'<script>self.__next_f.push('+JSON.stringify([1,s])+')</script>').join('')
}
const bulletin=(text=desc)=>platform.bulletin(page(text),id,now)
const compile=result=>tv.compile(data,result,[]).get('42')
test('A year boundary retains both KST times. Watch addresses and the provider announcement stay separate.',()=>{
 assert.deepEqual(platform.posts(index()),[id])
 const rows=bulletin()
 const next=JSON.parse(serialize(importListings(data,rules,rows,now,{})))
 const info=compile(next)
 assert.equal(info.type,'official');assert.equal(info.id,'coupang')
 assert.equal(info.bulletin,platform.announcement(id))
 assert.equal(info.target,'https://www.coupangplay.com/')
 assert.equal(info.access,undefined)
 assert.equal(info.airtime,'2026-12-31T23:55')
 assert.equal(next.matches['42'][0],t)
 assert.equal(next.reviews['42'].status,'matched')
 assert.deepEqual(next.reviews['42'].providers,['coupang'])
 assert.equal(importListings(data,next,rows,now+60000,{}),next)
 const rollover=bulletin('프리미어리그 중계 일정\n1/1 (금) 오전 12:00 - 입스위치 vs 브렌트포드 [무료 생중계]')
 assert.equal(rollover[0].start,t)
 assert.equal(compile(importListings(data,rules,rollover,now)).access,'free')
})
test('Do not infer coverage from another channel, year, weekday, league, reversed pair, ambiguous time or missing notice',()=>{
 assert.throws(()=>platform.posts(index('other')))
 assert.throws(()=>platform.announcement('bad&list=1a'))
 assert.throws(()=>platform.bulletin(page(desc,'other'),id,now))
 assert.throws(()=>platform.bulletin(page(),'newvideo001',now))
 assert.throws(()=>platform.bulletin(page(desc,channel,'2025. 12. 30.'),id,now))
 for(const text of [desc.replace('목','금'),desc.replace('입스위치 vs 브렌트포드','브렌트포드 vs 입스위치'),
  desc.replace('프리미어리그','라리가'),desc.replace('프리미어리그','여자 프리미어리그'),
  desc.replace('11:55','10:55'),desc.replace('11:55','11:57'),desc.replace('중계 일정','하이라이트')]){
  assert.equal(importListings(data,rules,bulletin(text),now),rules)
 }
 const duplicate={...data,events:{42:fixture,43:['2027-01-01T00:05',...fixture.slice(1)]}}
 assert.equal(importListings(duplicate,rules,bulletin(),now),rules)
})
test('TVING live bands are per-programme. Do not convert a channel into a unique fixture URL or assume a fee.',()=>{
 const rows=platform.tving(bands())
 const next=JSON.parse(serialize(importListings(data,rules,rows,now,{})))
 const info=compile(next)
 assert.equal(info.id,'tving');assert.equal(info.channel,true)
 assert.equal(info.direct,undefined);assert.equal(info.access,undefined)
 assert.equal(info.target,'https://www.tving.com/live/C12345')
 const paid=platform.tving(bands({title:pair+' (유료 중계)'}))
 assert.equal(compile(importListings(data,rules,paid,now)).access,'paid')
 assert.deepEqual(platform.tving(bands({},'프로농구 중계')),[])
 for(const patch of [{type:'VOD'},{title:pair+' 하이라이트'},{code:'C123?list=1'},{broadcastStartTime:20261231236100}])
  assert.deepEqual(platform.tving(bands(patch)),[])
 assert.throws(()=>platform.tving('<html>no data</html>'))
})
test('Absence and simultaneous providers cannot cancel or replace a listing. Require a matching explicit withdrawal.',()=>{
 const before=importListings(data,rules,platform.tving(bands()),now)
 const later=now+60000
 const cancel=platform.tving(bands({title:pair+' (중계 취소)'}))
 assert.equal(importListings(data,before,[],later),before)
 assert.equal(importListings(data,before,bulletin(),later),before)
 assert.equal(importListings(data,before,[...platform.tving(bands()),...cancel],later),before)
 const withdrawn=importListings(data,before,cancel,later)
 assert.equal(compile(withdrawn).withdrawn,true)
 assert.equal(withdrawn.streams,undefined)
 const next=importListings(data,before,[...cancel,...bulletin()],later)
 assert.equal(compile(next).id,'coupang')
 assert.match(compile(next).notice,/티빙 → 쿠팡플레이/)
 assert.equal(next.streams,undefined)
})
test('A verified notice remains in the recheck set after the channel page rotates. Individual network failures preserve evidence.',async()=>{
 const before=importListings(data,rules,bulletin(),now)
 const read=async url=>{
  if(url===sources.coupang)return index().replace('프리미어리그','다른 종목')
  if(url===platform.announcement(id))return page()
  throw Error('unavailable')
 }
 const {records,coverage}=await collect(before,now,read)
 assert.deepEqual(records,bulletin());assert.deepEqual(coverage.missing,['tving'])
 const none=await collect(before,now,async()=>{throw Error('offline')})
 const retained=importListings(data,before,none.records,now+60000,none.coverage)
 assert.deepEqual(retained.matches,before.matches)
 assert.deepEqual(retained.reviews['42'].missing,['coupang','tving'])
 assert.equal(retained.reviews['42'].status,'unavailable')
 const recovered=importListings(data,retained,records,now+120000,coverage)
 assert.equal(recovered.reviews['42'].status,'matched')
})
test('The official feed recovers an unavailable channel page and accepts only a per-fixture watching URL',async()=>{
 const url='https://www.coupangplay.com/play/a-test-event'
 const xml='<feed><entry><yt:channelId>'+channel+'</yt:channelId><yt:videoId>'+id+'</yt:videoId>'+
  '<uri>https://www.youtube.com/channel/'+channel+'</uri><published>2026-12-30T01:00:00+00:00</published>'+
  '<media:description>'+desc+' '+url+'</media:description></entry></feed>'
 const {records,coverage}=await collect(rules,now,async path=>{
  if(path===platform.feedUrl)return xml
  throw Error('unavailable')
 })
 assert.equal(records.length,1)
 const info=compile(importListings(data,rules,records,now,coverage))
 assert.equal(info.direct,true);assert.equal(info.target,url)
 assert.equal(info.bulletin,platform.announcement(id))
 assert.equal(platform.feed(xml.replace(channel,'other'),now).length,0)
 assert.equal(platform.feed(xml.replace('www.coupangplay.com','www.coupangplay.com.example'),now).length,0)
})
