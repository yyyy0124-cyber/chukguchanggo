const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8')
const json=file=>JSON.parse(read(file))
const key='/records/finder105.json'
async function lookup(index,offline=false){
 const window={ccNewsTitle:s=>s,ccPlayerName:s=>s,ccBroadcast:require('../pulse/broadcast.js')}
 const fetch=async url=>({ok:true,headers:{get:()=>offline?'1':null},json:()=>url===key?index:json(url)})
 class Clock extends Date{static now(){return Date.parse('2026-12-27T02:00:00+09:00')}}
 vm.runInNewContext(read('finder70.js'),{window,fetch,Date:Clock,AbortSignal})
 const finder=window.ccFinder70
 assert.equal(await finder.load(json('discovery-index.json')),0)
 return q=>finder.search(q,[])
}
const url=(player,id)=>'/players/analysis/?player='+player+'&game='+id

test('the player ledger and the search index use the same match IDs, minutes and ratings',async()=>{
 const index=json(key),find=await lookup(index)
 const people=json('records/archive135.json').players
 assert.deepEqual(Object.keys(index.appearances).sort(),people.map(p=>p.id).sort())
 for(const {id,name} of people){
  const {games}=json('records/players/'+id+'/games135.json')
  assert.deepEqual(index.appearances[id],games.map(g=>[g.id,(g.kickoff||g.date).slice(0,16),g.opponent,
   g.competition,g.status,g.stats.minutes??null,g.stats.rating??null,g.stats.goals??null,g.stats.assists??null,g.opponentId??null]))
  const cards=find(name+' 전체 경기 기록').filter(x=>x.url.startsWith('/players/analysis/'))
  assert.equal(cards.length,games.length,name)
  for(const g of games){
   const query=name+' '+g.date+' '+g.competition+' '+g.opponent+' 평점'
   const first=find(query)[0]
   assert.equal(first?.url,url(id,g.id),query)
   assert.ok(first.sensitive&&first.detail.includes(g.status),query)
   assert.ok(first.title.includes(g.opponent)&&first.category.includes(g.date)&&first.category.includes(g.competition),query)
   if(g.stats.minutes!=null)assert.ok(first.detail.includes(g.stats.minutes+'분'),query)
   assert.ok(first.detail.includes('평점 '+(g.stats.rating??'미제공')),query)
  }
 }
})

test('a dated search uses that game rather than the latest match or a different opponent',async()=>{
 const index=json(key)
 index.appearances['son-heung-min']=[
  ['111','2026-12-03T09:30','세인트루이스 시티','MLS컵 플레이오프','선발',90,6.6,0,0,'1427963'],
  ['5071358','2026-09-13T09:30','스포팅 캔자스시티','MLS','선발',90,6.7,0,0,'6604'],
  ['222','2026-07-26T19:30','스포팅 캔자스시티','MLS','교체',17,7.7,1,0,'6604']
 ]
 const find=await lookup(index,true)
 for(const q of ['손흥민 2026년 9월 13일 평점','쏘니 2026-09-13 출전시간','손흥민 9/13 스포팅 캔자스시티전 평점',
  '스포팅 캔자스시티 손흥민 2026.9.13 MLS 분석','손흥민 MLS 2026-09-13 오전 평점']){
  const hit=find(q)[0]
  assert.equal(hit?.url,url('son-heung-min','5071358'),q)
  assert.equal(hit.detail,'선발 90분 · 평점 6.7')
  assert.ok(hit.saved&&hit.sensitive)
 }
 const all=find('손흥민 MLS 스포팅 캔자스시티전 출전시간').filter(x=>x.url.startsWith('/players/analysis/'))
 assert.deepEqual(Array.from(all,r=>r.url),['5071358','222'].map(id=>url('son-heung-min',id)))
 for(const q of ['손흥민 2026년 9월 14일 평점','손흥민 2026년 9월 13일 EPL 평점','손흥민 2026-09-13 오후 평점',
  '손흥민 2026-09-13 다른구단 출전시간','손흥민 2026-02-30 평점']){
  assert.ok(!find(q).some(x=>x.url.startsWith('/players/analysis/')||/평점 \d|최근 기록/.test(x.detail)),q)
 }
})

test('a same-day double header and a date-like club name remain distinct',async()=>{
 const index=json(key)
 index.appearances['1341538']=[
  ['11','2026-12-19T21:30','뉴캐슬','프리미어리그','벤치 미출전',null,null,null,null,'10261'],
  ['12','2026-12-19T04:00','크리스털 팰리스 U21','프리미어리그 2','명단 제외',null,null,null,null,'1267874']
 ]
 index.appearances['hwang-in-beom']=[
  ['13','2026-09-05T01:00','모레이렌스','포르투갈 프리메이라리가','교체',26,6.2,0,0,null],
  ['14','2025-12-21T03:00','상대 구단','UEFA 챔피언스리그','선발',76,6.8,0,0,null]
 ]
 const find=await lookup(index)
 assert.equal(find('김지수 2026-12-19 평점').filter(x=>x.url.startsWith('/players/analysis/')).length,2)
 for(const [term,id] of [['프리미어리그','11'],['EPL','11'],['프리미어리그 2','12'],['새벽','12']]){
  const hit=find('김지수 2026-12-19 '+term+' 평점')[0]
  assert.equal(hit.url,url('1341538',id))
  assert.doesNotMatch(hit.detail,/0분|평점 \d/)
 }
 assert.equal(find('모레이렌스 황인범 평점')[0].url,url('hwang-in-beom','13'))
 assert.equal(find('황인범 12월 21일 챔스 평점')[0].url,url('hwang-in-beom','14'))
 assert.ok(!find('황인범 2026년 12월 21일 챔스 평점').some(r=>r.url===url('hwang-in-beom','14')))
})
