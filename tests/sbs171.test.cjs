'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const {schedule,collect}=require('../_editorial/sbs171.cjs')
const tv=require('../pulse/broadcast.js')

// Public schedule for the 2023/24 Ligue 1 opener. The same pairing ran several
// times later that day, with different rerun and first-transmission flags.
const original={title:'2023-24 프랑스 리그1 1R 파리 생제르맹: 로리앙',description:'',
 start_time:'03:50',onair_flag:'0',live_flag:'1',substitution_flag:'',broad_code2:'0000000000'}
const parse=(rows,channel='ESPN')=>schedule(JSON.stringify(rows),'2023-08-13',channel)
test('SBS Sports keeps the live match only and respects TV-only rights',()=>{
 const rows=parse([original,{...original,live_flag:'0',start_time:'07:05',broad_code2:'1010000000'},
  {...original,live_flag:'2',start_time:'12:15',title:original.title.replace('1R','하이라이트 1R')}])
 assert.deepEqual(rows,[{key:'sbs',provider:'sbs',code:'53',start:'2023-08-13T03:50',
  teams:['파리 생제르맹','로리앙'],noStream:true,
  source:'https://www.sbs.co.kr/schedule/index.html?type=tv&channel=ESPN&pmDate=20230813'}])
})

test('Channel URLs require explicit online permission and never imply free viewing',()=>{
 const game={...original,onair_flag:'1',title:'프리메이라리가 16R FC 포르투:CD 나시오날'}
 for(const [channel,id] of [['ESPN','S02'],['SBS','S01']]){
  const [r]=parse([game],channel)
  assert.equal(r.stream,'https://www.sbs.co.kr/live?id='+id)
  assert.equal(r.free,undefined)
  assert.equal(r.paid,undefined)
  assert.equal(r.code,'프리메이라리가')
  assert.deepEqual(r.teams,['FC 포르투','CD 나시오날'])
 }
 const [unknown]=parse([{...game,onair_flag:''}])
 assert.equal(unknown.stream,undefined)
 assert.equal(unknown.noStream,undefined)
})

test('Match confirms only for a unique, ordered fixture and drops a revoked online link',()=>{
 const {importListings}=require('../_editorial/broadcast107.cjs')
 const t='2023-08-13T04:00',now=tv.kick(t)-3600000
 const row=[t,'1','2','53','','PSG vs 로리앙']
 const data={players:{},leagues:{},events:{123:row}}
 const initial={matches:{},competitions:[],checked:'2023-08-12'}
 const records=parse([{...original,onair_flag:'1'}])
 const next=importListings(data,initial,records,now)
 const info=tv.compile(data,next,[]).get('123')
 assert.equal(info.type,'official')
 assert.equal(info.name,'SBS Sports')
 assert.equal(info.source,records[0].source)
 assert.equal(info.airtime,'2023-08-13T03:50')
 assert.equal(info.channel,true)
 assert.equal(info.direct,undefined)
 assert.equal(info.target,'https://www.sbs.co.kr/live?id=S02')
 const offline=importListings(data,next,parse([original]),now+60000)
 const tvOnly=tv.compile(data,offline,[]).get('123')
 assert.equal(tvOnly.target,records[0].source)
 assert.equal(tvOnly.channel,undefined)
 assert.equal(tvOnly.type,'official')
 for(const patch of [{code:'54'},{teams:['로리앙','PSG']},{start:'2023-08-13T03:20'}])
  assert.equal(importListings(data,initial,[{...records[0],...patch}],now),initial)
 const two={...data,events:{123:row,456:['2023-08-13T04:15',...row.slice(1)]}}
 assert.equal(importListings(two,initial,records,now),initial)
})

test('Extended airtimes shift the date once and retain the correct channel schedule',()=>{
 const data=JSON.stringify([{...original,title:'EFL 챔피언십 25R',description:'버밍엄 시티 vs 카디프 시티',
  start_time:'24:40',substitution_flag:'0'}])
 for(const channel of ['ESPN','SBS']){
  const [r]=schedule(data,'2026-12-31',channel)
  assert.equal(r.start,'2027-01-01T00:40')
  assert.equal(r.code,'EFL 챔피언십')
  assert.deepEqual(r.teams,['버밍엄 시티','카디프 시티'])
  assert.equal(new URL(r.source).searchParams.get('pmDate'),channel==='SBS'?'20261231':'20270101')
 }
})

test('Reject reruns, substitute programmes, ambiguous teams and invalid dates',()=>{
 const changes=[{live_flag:'2'},{live_flag:undefined},{broad_code2:'1000000000'},
  {substitution_flag:'1'},{start_time:'25:60'},{start_time:'30:00'},
  {description:'취소'},{description:'레알 vs 바르셀로나'},{title:'EFL 챔피언십 3R A:B / C:D'},
  {title:'포르투갈 리그컵 A:B'},{title:'프리메이라리가 U21 A:B'},
  {title:'프리메이라리가 A:B (하이라이트)'},{title:'프리메이라리가 A:B (녹화)'}]
 assert.deepEqual(parse(changes.map(x=>({...original,...x}))),[])
 assert.throws(()=>schedule('[]','2026-12-29','SBS'))
 assert.throws(()=>schedule('[{}]','2026-02-29','ESPN'))
 assert.throws(()=>schedule('[]','2026-12-29','arbitrary'))
})

test('SBS fetches only unique upcoming player days and tolerates a missing adjacent grid',async()=>{
 const now=tv.kick('2026-12-31T13:00')
 const rows={'1':['2027-01-01T00:50','a','b','53',''],'2':['2027-01-01T01:50','a','c','53',''],
  '3':['2027-01-02T02:30','z','b','53','pending'],'4':['2027-01-04T13:00','a','c','53',''],
  '5':['2027-01-02T04:50','b','c','53',''],'6':['2026-12-31T07:00','a','b','53','']}
 const data={events:rows,players:{one:'a',former:'c'},playerUntil:{former:'2026-12-30'}}
 const urls=[],missing=[]
 const load=async url=>{
  urls.push(url)
  if(url.endsWith('/2026/12/31/ESPN.json'))return JSON.stringify([{...original,start_time:'24:35'}])
  if(url.endsWith('/2027/1/1/SBS.json'))throw Error('offline')
  return JSON.stringify([{...original,live_flag:'0'}])
 }
 const found=await collect(data,now,load,()=>missing.push(true))
 assert.equal(missing.length,1)
 assert.equal(urls.length,4)
 assert.equal(new Set(urls).size,4)
 assert(urls.every(u=>u.startsWith('https://static.cloud.sbs.co.kr/schedule/')))
 assert.equal(found.length,1)
 assert.equal(found[0].start,'2027-01-01T00:35')
 await assert.rejects(collect(data,now,async()=>'<html>'))
 const empty=await collect({...data,players:{one:null}},now,load)
 assert.deepEqual(empty,[])
 assert.equal(urls.length,4)
})
