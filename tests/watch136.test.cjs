'use strict'
const {test}=require('node:test'),assert=require('node:assert/strict')
const tv=require('../pulse/broadcast.js')
const editor=require('../_editorial/broadcast.cjs')
const t='2026-12-27T00:00',pair='홈팀 vs 원정팀',checked='2026-12-26T15:00',now=tv.kick(checked)
const data={players:{x:'1'},events:{id:[t,'1','2','cup','',pair,'/match/']},leagues:{}}
const people=[{id:'x',name:'한국 선수'}]
const channel='https://www.tving.com/live/C52205'
const stream='https://www.coupangplay.com/play/event-id'
const source='https://www.youtube.com/@CoupangPlaySports/videos'
const row=[t,'official','coupang',source,checked,pair]
const initial={checked,competitions:[],matches:{}}
const guide=(rules,players=people)=>tv.compile(data,rules,players)
const get=rules=>guide(rules).get('id')
const count=(rules,type)=>tv.select(data,guide(rules),{view:'week',type},now).length
const store=(input,rule=initial)=>JSON.parse(editor.serialize(editor.merge(data,rule,[['id',...input]],now)))

test('Only a verified match URL is direct. A TVING channel is not a unique fixture player.',()=>{
 const tvRow=[t,'official','tving','https://www.tving.com/sports',checked,pair]
 const rules=store([...tvRow,null,channel])
 const a=get(rules)
 assert.equal(a.channel,true)
 assert.equal(a.target,channel)
 assert.match(tv.actionLabel(a),/실시간 채널/)
 assert.equal(count(rules,'direct'),0)
 assert.equal(count(rules,'feeUnknown'),1)
 assert.equal(count(rules,'free')+count(rules,'paid'),0)
 assert.equal(tv.streamTarget('tving',channel+'?redirect=https://example.org'),undefined)
 for(const link of [stream,'https://tvnsports.cjenm.com/ko/tvnsports/schedule/','https://www.tving.com.evil.example/live/C52205','data:,x','https://www.tving.com/live/schedule']){
  assert.throws(()=>store([...tvRow,null,link]))
 }
 const official=store([...row,'paid',stream])
 assert.equal(get(official).target,stream)
 assert.equal(count(official,'direct'),1)
 assert.equal(count(official,'paid'),1)
 assert.equal(count(official,'feeUnknown'),0)
 const shifted=structuredClone(official)
 shifted.streams.id[1]='원정팀 vs 홈팀'
 assert.equal(get(shifted).direct,undefined)
 assert.notEqual(get(shifted).target,stream)
})
test('The exact verified sports channel is evidence. A bulletin never doubles as a stream.',()=>{
 const rules=store(row)
 rules.bulletins={id:[t,pair,'coupang','a12_-345678']}
 const g=get(JSON.parse(editor.serialize(rules)))
 assert.equal(g.bulletin,'https://www.youtube.com/watch?v=a12_-345678')
 assert.equal(g.target,'https://www.coupangplay.com/')
 assert.match(tv.proof(g),/쿠팡플레이 공식 공지/)
 for(const link of [source+'?',source+'2',source.replace('Sports','Sport'),source.replace('youtube.com','youtube.com.example')]){
  assert.throws(()=>store([t,'official','coupang',link,checked,pair]))
 }
 assert.throws(()=>store([t,'official','tving',source,checked,pair]))
 for(const [i,value] of [[0,checked],[1,'원정팀 vs 홈팀'],[2,'spotv'],[3,'wrong&id=123']]){
  const changed=structuredClone(rules)
  changed.bulletins.id[i]=value
  assert.equal(get(changed).bulletin,undefined)
 }
})
test('Review coverage, Korean-player filter, stale estimates and missing data stay distinct',()=>{
 const reviews={id:{t,title:pair,window:24,status:'partial',checked,providers:['tvn','spotv'],missing:['tving','coupang','bad','tvn']}}
 const a={...initial,reviews}
 assert.equal(count(a,'pending'),1)
 assert.equal(count(a,'feeUnknown')+count(a,'free')+count(a,'paid'),0)
 assert.equal(tv.select(data,guide(a,[]),{view:'week',type:'pending'},now).length,0)
 assert.deepEqual(get(a).review.missing,['tving','coupang'])
 assert.equal(get(a).review.window,24)
 assert.equal(tv.description(get(a)),'중계 확인 중')
 assert.doesNotMatch(tv.description(get(a)),/대기|재확인|시간 전/)
 assert.equal(count(store(row),'pending'),0)
 const cancelled=store([t,'withdrawn','tving','https://www.tving.com/sports',checked,pair])
 assert.equal(count(cancelled,'pending'),0)
 assert.equal(count(cancelled,'withdrawn'),1)
})
test('Provider correction, fee, explicit withdrawal and return are distinct one-off alerts',()=>{
 let rules=store([t,'official','tving','https://www.tving.com/sports','2026-12-26T10:00',pair,null,channel])
 const active={id:{t,pair,value:tv.observed(get(rules))}}
 function update(next){
  rules=store(next,rules)
  const a=tv.changesFor(data,guide(rules),active,now)
  assert.equal(a.length,1)
  assert.equal(tv.changesFor(data,guide(rules),active,now).length,0)
  return a[0].info
 }
 const official=(time,...more)=>[t,'official','coupang',source,'2026-12-26T'+time,pair,...more]
 assert.match(update(official('11:00')).notice,/티빙 → 쿠팡플레이/)
 assert.equal(rules.streams,undefined)
 assert.match(update(official('12:00','free',stream)).notice,/무료 시청/)
 assert.equal(tv.changesFor(data,guide(initial),active,now).length,0)
 const off=update([t,'withdrawn','coupang',source,'2026-12-26T13:00',pair])
 assert.equal(off.withdrawn,true)
 assert.equal(off.id,'coupang')
 assert.equal(off.target,undefined)
 assert.equal(count(rules,'changed'),1)
 assert.equal(rules.streams,undefined)
 assert.match(update(official('14:00','paid')).notice,/중계 재편성/)
 assert.equal(tv.changesFor(data,guide(store(official('11:00'))),active,now).length,0)
})
test('Terrestrial schedules can substantiate a match but not free access without confirmation',()=>{
 for(const id of ['kbs','mbc','sbs']){
  const url=tv.providers[id][1],r=store([t,'official',id,url,checked,pair])
  assert.equal(count(r,'feeUnknown'),1)
  assert.equal(get(r).target,url)
  assert.throws(()=>store([t,'official',id,'https://www.tving.com/sports',checked,pair]))
 }
})
