const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8')
const json=file=>JSON.parse(read(file))
const a='hwang-in-beom',b='song-min-kyu',id='5887722',t='2026-12-29T05:45'
async function setup(edit=()=>{}){
 const book=json('teams/data41/subscriptions/index.json'),records=json('records/finder105.json')
 const roster=['FC 포르투','CD 나시오날']
 book.teams['9773']=[roster[0],'porto']
 book.teams['10214']=[roster[1],'nacional']
 book.players[a]='9773';book.players[b]='10214';book.playerUntil={};book.playerSince={}
 book.events={[id]:[t,'9773','10214','프리메이라리가','',roster.join(' vs '),'/match/?player='+a+'&date=2026-12-29']}
 book.aliases={}
 const live={[id]:{t,a:'9773',b:'10214',state:'pre',names:roster,source:'FotMob',u:'/matches/a#'+id,kr:[[0,'623698','황인범',roster[0],a],[1,'927102','송민규',roster[1],b]]}}
 const feed={channel:'UCrnWcWwlBUSvYra46zPqK_w',videos:[],shorts:[
  {id:'clip1234567',title:'엄지성 김민수 두 선수의 골 이야기'},
  {id:'clip1234568',title:'발렌시아에 맞선 이강인'},
  {id:'clip1234569',title:'김민수의 인터뷰'}]}
 records.appearances['lee-kang-in']=[['5868161','2026-12-13T22:00','발렌시아','라리가','선발',90,7.6,0,0,'10267']]
 records.appearances['eom-ji-sung']=[['5837029','2026-12-27T00:00','울버햄프턴','EFL 챔피언십','선발',90,8.1,0,1,'8602']]
 edit(book,live,feed)
 const data={'/teams/data41/subscriptions/index.json':book,'/records/finder105.json':records,
  '/pulse/lineups.json':live,'/news/youtube.json':feed,'/watch/listings.json':{matches:{},competitions:[]}}
 const window={ccNewsTitle:x=>x,ccPlayerName:x=>x,ccBroadcast:require('../pulse/broadcast.js'),ccVideoCatalog103:require('../insights/videos103.js').catalog}
 const fetch=async url=>({ok:true,headers:{get:()=>null},json:()=>data[url]||json(url)})
 class Clock extends Date{static now(){return Date.parse('2026-12-27T13:00:00+09:00')}}
 vm.runInNewContext(read('finder70.js'),{window,fetch,Date:Clock,AbortSignal})
 const api=window.ccFinder70
 await api.load(json('discovery-index.json'))
 return async(term,base=[])=>{await api.prepare(term);return api.search(term,base)}
}
test('league tables take priority over bare club listings and exclude individual scorer charts',async()=>{
 const find=await setup()
 for(const q of ['프리미어리그 순위','EPL 순위표','PL 팀 순위','프리미엄리그 순위']){
  const rows=await find(q,[{kind:'club',title:'첼시',url:'/teams/chelsea/'}])
  assert.equal(rows.length,1,q)
  assert.equal(rows[0].url,'/competitions/47/#standings')
 }
 assert.equal((await find('챔스 순위'))[0].url,'/competitions/42/#standings')
 const pl2=await find('프리미어리그 2 순위')
 assert.equal(pl2[0].url,'/competitions/9084/#standings')
 assert.equal(pl2.some(r=>r.url.startsWith('/competitions/47/')),false)
 for(const q of ['프리미어리그 득점 순위','세리에 B 순위','J2리그 순위']){
  assert.equal((await find(q)).some(r=>r.url.includes('#standings')),false,q)
 }
})
test('opposing players share one verified fixture, including reversed names and KST boundary checks',async()=>{
 const find=await setup()
 for(const q of ['12월 29일 황인범 송민규 방송','황인범 송민규 중계','송민규 황인범 중계','중계 송민규 황인범','황인범 vs 송민규','한국인 맞대결','코리안 더비']){
  const rows=await find(q),hit=rows[0]
  assert.equal(hit?.url,'/match/?day='+id,q)
  assert.equal(rows.filter(x=>x.mid===id).length,1)
  assert.match(hit.title,/황인범 vs 송민규/)
  assert.match(hit.detail,/FC 포르투 vs CD 나시오날.*중계 (확인 중|미확인)/)
  assert.equal(hit.sensitive,false)
 }
 assert.equal((await find('12월 28일 황인범 송민규 중계')).length,0)
 for(const change of [d=>d.playerUntil[a]='2026-12-28',d=>d.players[b]='9773',d=>d.events[id][4]='cancelled']){
  const lookup=await setup(change)
  assert.equal((await lookup('송민규 황인범 중계')).some(x=>x.mid===id),false)
 }
 const changed=await setup((d,r)=>r[id].a='9999')
 assert.notEqual((await changed('황인범 송민규 중계'))[0].url,'/match/?day='+id)
})
test('catalog results are order independent, retain the requested subject and never label a suggestion as a video',async()=>{
 const find=await setup()
 const first=(await find('김민수 엄지성'))[0]
 assert.equal(first.kind,'video')
 assert.equal(first.url,(await find('엄지성 김민수'))[0].url)
 for(const q of ['김민수 골 영상','골 김민수 영상','영상 김민수 골','이강인 발렌시아 영상','발렌시아 영상 이강인']){
  const hit=(await find(q))[0]
  assert.equal(hit?.kind,'video',q)
  assert.match(hit.url,/^\/videos\/\?q=/)
  assert.match(hit.category,/1편$/)
  assert.equal(hit.sensitive,true)
 }
 const suggestion=(await find('황인범 인터뷰 영상'))[0]
 assert.equal(suggestion?.kind,'match')
 assert.ok(suggestion.recommendation)
 assert.match(suggestion.category,/관련 경기/)
 assert.ok(!(await find('이강인 인터뷰 영상')).some(x=>x.kind==='video'))
})
test('player, opponent and stat order, aliases and unambiguous spelling corrections',async()=>{
 const find=await setup()
 for(const q of ['평점 이강인 발렌시아','발렌시아 이강인 평점','이강인 평점 발렌시아','이강인 발렌샤아 평점']){
  const hit=(await find(q))[0]
  assert.equal(hit?.url,'/players/analysis/?player=lee-kang-in&game=5868161',q)
  assert.match(hit.detail,/평점 7.6/)
 }
 assert.equal((await find('이강인 발렌샤아 평점'))[0].correction,'발렌시아')
 assert.match((await find('엄지성 울버햄튼 도움'))[0].detail,/1도움/)
 assert.match((await find('나시오날 황인범 중계'))[0].detail,/중계/)
 assert.equal((await find('김민재 미등록구단 평점')).some(x=>x.recommendation),false)
})
