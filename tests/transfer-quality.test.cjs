const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs')
const m=require('../transfer/market33.js')
const live=require('../transfer/records.json')
const move={name:'홍길동',src:'서울',to:'울산',type:'임대',url:'https://www.fcseoul.com/news/test',day:'2026-12-15',fee:'금액 미확인',details:'임대'}
const story={name:move.name,src:move.src,to:move.to,day:move.day,stage:'협상 보도',url:'https://www.skysports.com/news/test',site:'스카이스포츠',details:'협상 중'}
const sample={version:1,checked:'2026-12-16T12:00+09:00',deals:[move],reports:[story]}
const now=Date.parse(sample.checked)

test('Current routes and announcement evidence are independent of the optional archives',()=>{
 const combined=m.mergeRegister(m.mergeRegister(live,require('../transfer/archive.json')),m.unpackSeasons(require('../transfer/seasons.json')))
 assert.ok(m.validate(live))
 assert.ok(m.validate(combined))
 const t=Date.parse(live.checked)
 assert.deepEqual(m.liveRoutes(live,t),m.liveRoutes(combined,t))
 for(const h of live.history||[])assert.ok(live.deals.some(x=>x.name===h.name&&x.src===h.src&&x.to===h.to&&x.day===h.announced))
})
test('Reject invalid timestamps, season labels, mixed fields and untrusted estimates',()=>{
 assert.ok(m.validate(sample,now))
 const seasonal={...move,day:undefined,season:'2025 여름'}
 assert.ok(m.validate({...sample,deals:[seasonal]},now))
 const estimate={...story,period:'2026 겨울',fee:'100만 유로',url:'https://www.skysports.com.evil.example/news/test'}
 for(const change of [{checked:'2026-02-30T12:00+09:00'},{checked:'2026-12-15T24:00+09:00'},
  {deals:[{...seasonal,season:'2025 야간'}]},{deals:[{...move,stage:story.stage}]},
  {reports:[{...story,type:move.type}]},{deals:[move,{...move,name:'홍 길동'}]},{estimates:[estimate]}]){
  assert.equal(m.validate({...sample,...change},now),false,JSON.stringify(change))
 }
})
test('Only dated subsequent transfers close a current report at the Korean day boundary',()=>{
 const at=Date.parse(story.day+'T00:00:00+09:00')
 for(const d of [{...move,day:undefined,season:'2024 여름'},{...move,day:'2026-12-14'},{...move,type:'재계약',src:move.to}]){
  const data={...sample,deals:[d]}
  assert.deepEqual(m.currentReports(data,at-1),[])
  assert.deepEqual(m.currentReports(data,at),[story])
  assert.deepEqual(m.currentReports(data,at+7*86400000),[])
 }
 assert.deepEqual(m.currentReports(sample,now),[])
})
test('Six transfer views share navigation, current location and script version',()=>{
 const routes=['','winter/','player/','targets/','stats/','sources/'].map(s=>'/transfer/'+s)
 const versions=new Set()
 for(const path of routes){
  const html=fs.readFileSync('.'+path+'index.html','utf8')
  const nav=html.match(/<nav class="nav12"[^>]*>([\s\S]*?)<\/nav>/)[1]
  const links=Array.from(nav.matchAll(/<a href="([^"]+)"([^>]*)>/g))
  assert.deepEqual(links.map(x=>x[1]),routes)
  assert.deepEqual(links.filter(x=>x[2].includes('aria-current="page"')).map(x=>x[1]),[path])
  versions.add(html.match(/market33\.js\?v=([^"]+)/)[1])
  if(!['/transfer/player/','/transfer/'].includes(path))assert.doesNotMatch(html,/player-photos\/desk\.js/)
 }
 assert.equal(versions.size,1)
})
