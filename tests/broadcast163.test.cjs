'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const tv=require('../pulse/broadcast.js'),alerts=require('../pulse/alerts93.js')
const t='2031-01-01T00:10',pair='서울 vs 수원',checked='2030-12-31T23:55'
const source='https://www.spotvnow.co.kr/football/schedule',stream='https://www.spotvnow.co.kr/live/fixture163'
const data={players:{},leagues:{},events:{123:[t,'1','2','cup','',pair,'/match/?game=123']}}
const now=tv.kick(checked)
const row=[t,'official','spotv',source,checked,pair]
const guide=(url,fixture=row)=>tv.compile(data,{matches:{123:fixture},streams:{123:[t,pair,'spotv',url]}},[])
const watches=()=>({123:tv.baseline(t,pair,guide().get('123'))})

test('Early and final reviews stay internal and refresh across KST midnight',()=>{
 for(const window of [72,24,6,1,0.25]){
  const review={t,title:pair,window,checked,status:'partial',providers:['spotv']}
  const info=tv.compile(data,{reviews:{123:review}},[]).get('123')
  assert.equal(info.review.window,window)
  assert.equal(tv.description(info),'중계 확인 중')
 }
 assert.equal(tv.refreshDelay(data,now-1),300000)
 assert.equal(tv.refreshDelay(data,now),60000)
 assert.equal(tv.refreshDelay(data,tv.kick(t)+5*60000),60000)
 assert.equal(tv.refreshDelay(data,tv.kick(t)+5*60000+1),300000)
 assert.equal(tv.refreshDelay({events:{123:[t,'1','2','cup','postponed']}},now),300000)
})

test('A verified event player arriving after confirmation alerts once, even across transient missing data',()=>{
 const news=[...row]
 news[3]='https://www.spotv.net/news/news_detail.asp?idx=123'
 const info=guide(undefined,news).get('123')
 assert.equal(tv.proof(info),'SPOTV 공식 공지')
 assert.equal(info.direct,undefined)
 assert.equal(info.access,undefined)
 const active=watches(),poll=(...args)=>tv.changesFor(data,guide(...args),active,now)
 for(const bad of [source,stream+'?next=bad',stream+'#redirect',source.replace('football','live'),'https://www.tving.com/live/C52205']){
  assert.equal(guide(bad).get('123').direct,undefined)
  assert.deepEqual(poll(bad),[])
 }
 assert.equal(poll(stream)[0].info.notice,'시청 링크 공개')
 assert.deepEqual(poll(stream),[])
 assert.deepEqual(poll(),[])
 assert.deepEqual(poll(stream),[])
 assert.equal(poll(stream+'b')[0].info.notice,'시청 링크 변경')
 assert.deepEqual(poll(stream+'b'),[])
 const old=watches()
 delete old[123].stream
 assert.deepEqual(tv.changesFor(data,guide(stream),old,now),[])
 assert.equal(old[123].stream,stream)
})

test('A direct subscription ignores unverified withdrawals and stale checks. Fee and player updates share one alert',()=>{
 const active=watches(),poll=(...args)=>tv.changesFor(data,guide(...args),active,now)
 assert.deepEqual(poll(stream,[t,'withdrawn']),[])
 assert.deepEqual(poll(stream,[...row.slice(0,4),'2030-12-31T23:54',pair,'free']),[])
 const changes=poll(stream,[...row,'paid'])
 assert.equal(changes.length,1)
 assert.equal(changes[0].info.access,'paid')
 const cancelled=[t,'withdrawn',...row.slice(2)]
 assert.equal(poll(stream,cancelled)[0].info.withdrawn,true)
 assert.equal(active[123].stream,'')
 assert.deepEqual(poll(stream,cancelled),[])
 assert.equal(poll(stream).length,1)
})

test('Match alerts and dedicated watches share one baseline when a player opens or moves',()=>{
 const prefs={kinds:[],lead:30,quiet:false,broadcast:true}
 const settings={prefs,games:{123:{t,names:pair.split(' vs ')}}},history={}
 const poll=(url,watched={})=>alerts.broadcastAlerts(settings,data,guide(url),tv,history,watched,now)
 assert.deepEqual(poll(),[])
 assert.equal(poll(stream)[0].info.notice,'시청 링크 공개')
 assert.deepEqual(poll(stream),[])
 assert.deepEqual(poll(stream+'x',watches()),[])
 assert.deepEqual(poll(stream+'x'),[])
 assert.equal(poll(stream+'y')[0].info.notice,'시청 링크 변경')
})
