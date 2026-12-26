const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path')
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8')
const json=file=>JSON.parse(read(file))
const book='/teams/data41/subscriptions/index.json',list='/watch/listings.json',pulse='/pulse/lineups.json',records='/records/finder105.json'
async function finder(override={},time='2026-12-26T15:00:00+09:00'){
 let now=Date.parse(time),requests=0,saved=false
 const window={ccNewsTitle:s=>s,ccPlayerName:s=>s,ccBroadcast:require('../pulse/broadcast.js'),ccVideoCatalog103:require('../insights/videos103.js').catalog}
 const fetch=async url=>{
  if(url===pulse)requests++
  if(override[url]===null)throw Error('offline')
  return {ok:true,headers:{get:()=>url===pulse&&saved?'1':null},json:()=>override[url]||json(url)}
 }
 class Clock extends Date{static now(){return now}}
 vm.runInNewContext(read('finder70.js'),{window,fetch,Date:Clock,AbortSignal})
 const api=window.ccFinder70
 await api.load(json('discovery-index.json'))
 return {find:q=>api.search(q,[]),prepare:api.prepare,requests:()=>requests,advance:()=>now+=31000,offline:()=>saved=true}
}
test('every fallback head-to-head links to a final, scored fixture with the correct teams and home side',async()=>{
 const info=json(records),data=json('teams/data41/season47/calendar.json'),lookup=json('records/links103.json').teams
 const games=new Map(Object.values(data).flatMap(c=>c.games.map(g=>[String(g[4]),g])))
 for(const [id,[date,home,x,y,w,d,l,mid]] of Object.entries(info.recentPairs)){
  assert.ok(!info.duels[id]&&!info.meetings[id]&&w+d+l>0)
  const [t,a,b,score]=games.get(mid)
  assert.equal([lookup[a],lookup[b]].sort().join('--'),id)
  assert.equal(lookup[a],home)
  assert.equal(date,t.slice(0,10))
  if(score)assert.equal(x+'-'+y,score)
 }
 const sample=json(records),key='arsenal--liverpool'
 delete sample.duels[key];delete sample.meetings[key]
 sample.recentPairs[key]=['2026-11-02','liverpool',0,1,1,0,0,'5795501']
 const {find}=await finder({[records]:sample})
 for(const [term,summary] of [['아스널 리버풀 상대전적','1승 0무 0패'],['리버풀 vs 아스날 전적','0승 0무 1패']]){
  const item=find(term)[0]
  assert.equal(item.url,'/match/?fixture=5795501')
  assert.ok(item.sensitive&&item.detail.includes(summary)&&item.detail.includes('리버풀 0–1 아스널'))
 }
})
test('squad confirmation uses the right player, kickoff and alias, only when requested and fresh',async()=>{
 const schedule=json(book),id='lee-han-beom',t='2026-12-26T21:30',club=schedule.players[id]
 const names=[schedule.teams[club][0],'원정팀']
 const url='/match/?player='+id+'&date=2026-12-26'
 schedule.events={p137:[t,club,'','친선경기','',names.join(' vs '),url]}
 const row=[0,'1232253','이한범',names[0],id,'명단 대기']
 const fixture={t,a:club,b:'99987',names,kr:[row],state:'pre'}
 const api=await finder({[book]:schedule,[pulse]:{'137001':fixture}})
 const term='이한범 선발'
 await api.prepare('이한범 최근 평점')
 assert.equal(api.requests(),0)
 await api.prepare(term)
 await api.prepare('오늘 이한범 선발 명단')
 assert.equal(api.requests(),1)
 assert.equal(api.find(term)[0].url,url)
 assert.match(api.find(term)[0].title,/명단 발표 전/)
 assert.match(api.find('이한범 최근 선발')[0].url,/appearances/)
 row[5]='선발'
 assert.match(api.find('오늘 이한범 선발 명단')[0].title,/선발 확정/)
 row[5]='벤치'
 assert.match(api.find(term)[0].title,/벤치/)
 row[4]='lee-kang-in'
 assert.match(api.find(term)[0].title,/미확인/)
 row[4]=id;fixture.t='2026-12-26T21:45'
 assert.match(api.find(term)[0].title,/미확인/)
 fixture.t=t;row[5]='선발'
 api.advance()
 api.offline()
 await api.prepare(term)
 assert.match(api.find(term)[0].title,/미확인/)
})
test('KST free filter never infers access from a rights holder, paid slot or tomorrow',async()=>{
 const schedule=json(book),rules={competitions:[],matches:{}}
 schedule.events={}
 for(const [key,t,fee] of [['137001','2026-12-26T22:00','paid'],['137002','2026-12-26T23:59','free'],['137003','2026-12-27T00:00','free'],['137004','2026-12-26T21:00','']]){
  const title='뮌헨 vs 상대'+key
  schedule.events[key]=[t,'9823','','친선경기','',title,'/match/?fixture='+key]
  rules.matches[key]=[t,'official','spotv','https://www.spotvnow.co.kr/football/schedule','2026-12-26T14:30',title,fee]
 }
 const api=await finder({[book]:schedule,[list]:rules})
 const items=api.find('오늘 무료 중계')
 assert.equal(items[0].url,'/watch/?date=2026-12-26&status=free')
 assert.match(items[0].detail,/1경기/)
 assert.ok(items[1].url.endsWith('#tv-event-137002'))
 assert.ok(api.find('내일 무료 중계')[1].url.endsWith('#tv-event-137003'))
 assert.match(api.find('어제 무료 중계')[0].detail,/없어요/)
 const missing=await finder({[book]:schedule,[list]:null})
 assert.match(missing.find('오늘 무료 중계')[0].detail,/확인 중/)
})
test('period links respect year rollover, transfers, missing minutes, and complete player names',async()=>{
 const info=json(records)
 info.months['lee-kang-in']=[['2026-12','9906@2026/2027','구단 A',3,202,1,0,7],['2026-12','9910@2026/2027','구단 B',2,null,0,0,null]]
 const {find}=await finder({[records]:info},'2027-01-01T00:01:00+09:00')
 const result=find('이강인 12월 출전시간')
 assert.ok(result[0].url.endsWith('&period=9906%402026%2F2027&month=2026-12'))
 assert.ok(result[0].sensitive&&result[0].detail.includes('202분'))
 assert.match(result[1].detail,/출전 시간 미확인/)
 assert.match(find('2025년 12월 이강인 기록')[0].detail,/없어요/)
 assert.equal(find('이강인 vs 김민재 비교')[0].url,'/players/compare/?left=lee-kang-in&right=kim-min-jae')
 assert.ok(!find('김민재 김민재 비교').some(r=>r.url.startsWith('/players/compare/')))
 assert.equal(find('이강인 쇼츠')[0].url,'/videos/shorts/?entity=lee-kang-in')
 assert.equal(find('이강인 롱폼')[0].url,'/videos/long/?entity=lee-kang-in')
 assert.ok(find('해외파 월간 결산')[0].url.startsWith('/records/roundups/month/'))
})

test('the search preview uses the channel catalog and cannot count copies or unrelated players',async()=>{
 const feed={channel:'UCrnWcWwlBUSvYra46zPqK_w',videos:[{id:'long0123456',title:'이강인 지난 시즌 기록'}],
  shorts:[{id:'clip1234567',title:'이강인 두 골'},{id:'clip1234568',title:'이강인 두 골 #쇼츠'},{id:'clip1234569',title:'김민재 어시스트'}]}
 const {find,prepare}=await finder({'/news/youtube.json':feed})
 await prepare('이강인 쇼츠')
 const clips=find('이강인 쇼츠')
 assert.equal(clips[0].url,'/videos/shorts/?entity=lee-kang-in')
 assert.ok(clips[0].sensitive&&clips[0].category.endsWith('1편'))
 assert.equal(clips[0].detail,'이강인 두 골')
 assert.equal(find('이강인 롱폼')[0].detail,'이강인 지난 시즌 기록')
 assert.ok(!find('김민재 롱폼').some(item=>item.kind==='video'))
 assert.equal(find('어시스트 쇼츠')[0].url,'/videos/shorts/?q='+encodeURIComponent('어시스트'))
})
