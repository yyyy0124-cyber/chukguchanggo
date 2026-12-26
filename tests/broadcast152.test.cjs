'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const tv=require('../pulse/broadcast.js')
const t='2026-12-27T02:45',pair='킬마녹 vs 레인저스',checked='2026-12-27T00:17'
const at=tv.kick(t)
const data={players:{p:'8548'},teams:{8548:['레인저스','rangers']},leagues:{},events:{abc:[t,'8548','','x64','',pair,'/match/?player=p&date=2026-12-27']}}
const row=[t,'official','spotv','https://www.spotvnow.co.kr/football/schedule',checked,pair,'paid']
const url='https://www.spotvnow.co.kr/live/fixture152'
const sources={matches:{abc:row},streams:{abc:[t,pair,'spotv',url]}}
const players=[{id:'p',name:'김민수'}]
const compile=(rules=sources)=>tv.compile(data,rules,players)
test('Match badge names the provider, keeping coverage and fees separate from predictions',()=>{
 assert.equal(tv.badge(compile().get('abc')),'SPOTV NOW · 유료')
 assert.equal(tv.badge(compile({matches:{abc:[...row.slice(0,6),'free']}}).get('abc')),'SPOTV NOW · 무료')
 assert.equal(tv.badge(compile({matches:{abc:[t,'guide','spotv','https://www.chukppa.com/game/',checked,pair,'paid']}}).get('abc')),'SPOTV NOW 예상')
 assert.equal(tv.badge(compile({}).get('abc')),'중계 미확인')
 assert.equal(tv.badge(compile({matches:{abc:[t,'unlisted',...row.slice(2,6)]}}).get('abc')),'SPOTV NOW 미편성')
 assert.equal(tv.badge(compile({reviews:{abc:{t,title:pair,checked,window:6,status:'not_found',providers:['spotv']}}}).get('abc')),'중계 확인 중')
 assert.equal(tv.badge(compile({competitions:[[['x64'],'spotv','2026-01-01','2026-12-31',row[3]]]}).get('abc')),'SPOTV NOW · 대회 중계사')
})
test('Removing a match from upcoming after kickoff keeps the confirmed carrier, never stale players or fees',()=>{
 const last=new Map()
 const display=(rules,now,verified=true)=>tv.keepLive(data,compile(rules),last,now,verified).get('abc')
 assert.equal(display(sources,at-120000).target,url)
 assert.equal(display({},at-1).type,'unknown')
 const active=display({},at)
 assert.equal(active.name,'SPOTV NOW')
 assert.equal(active.retained,true)
 assert.equal(tv.badge(active),'기존 편성 · SPOTV NOW')
 assert.equal(active.direct,undefined)
 assert.equal(active.access,undefined)
 assert.equal(active.target,row[3])
 assert.equal(display(sources,at+120000).target,url)
 assert.equal(display({},at+3*3600000).type,'unknown')
 assert.equal(last.size,0)
 assert.equal(display(sources,at-1,false).target,url)
 assert.equal(display({},at+1).type,'unknown')
})
test('Explicit cancellations, fixture changes and calendar corrections invalidate earlier coverage',()=>{
 for(const kind of ['withdrawn','unlisted']){
  const history=new Map()
  tv.keepLive(data,compile(),history,at-1)
  const cancelled=tv.keepLive(data,compile({matches:{abc:[t,kind,...row.slice(2,6)]}}),history,at)
  assert.equal(cancelled.get('abc')[kind],true)
  assert.equal(tv.keepLive(data,compile({}),history,at+10).get('abc').name,undefined)
 }
 for(const [i,v] of [[0,'2026-12-27T02:30'],[1,'8597'],[3,'cup'],[5,'레인저스 vs 킬마녹']]){
  const history=new Map(),next=structuredClone(data)
  tv.keepLive(data,compile(),history,at-1)
  next.events.abc[i]=v
  const nextGuide=tv.compile(next,{},players)
  assert.equal(tv.keepLive(next,nextGuide,history,at+10).get('abc').name,undefined)
 }
})
test('An overlapping teammate entry cannot hide the verified fixture stream or its payment terms',()=>{
 const profile=opponent=>({id:'p',name:'김민수',fixtures:[{kickoff:t+':00+09:00',venue:'원정',opponent,
  checked:'2026-12-27T01:55',broadcast:{type:'official',name:'SPOTV NOW',url:row[3]}}]})
 const team=[profile('킬마녹'),profile('다른 클럽')]
 assert.equal(tv.compile(data,{},team).get('abc').name,'SPOTV NOW')
 const info=tv.compile(data,sources,team).get('abc')
 assert.equal(info.target,url)
 assert.equal(info.access,'paid')
 assert.equal(info.direct,true)
})
