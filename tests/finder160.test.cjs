const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8')
const json=file=>JSON.parse(read(file))
const tv=require('../pulse/broadcast.js')
const son='son-heung-min',kim='kim-min-jae',paik='paik-seung-ho'
const stamp='2026-12-27T00:00'
const playerEvent=[stamp,'8658','','EFL 챔피언십','','블랙번 로버스 vs 버밍엄 시티','/match/?player='+paik+'&date=2026-12-27']
const event=(id,t,comp='130',other='샌디에이고')=>[t,'867280','1701119',comp,'','LAFC vs '+other,'/match/?fixture='+id]
async function lookup(setup,time='2026-12-27T11:30',live={}){
 const book=json('teams/data41/subscriptions/index.json'),records=json('records/finder105.json')
 for(const [id,club] of [[son,'867280'],[kim,'9823'],[paik,'8658']]){
  book.players[id]=club
  delete book.playerSince[id]
  delete book.playerUntil[id]
 }
 book.events={}
 book.aliases={}
 records.matches={}
 records.finalTeams={}
 records.finals={}
 setup(book,records)
 const data={'/teams/data41/subscriptions/index.json':book,'/records/finder105.json':records,'/pulse/lineups.json':live}
 const window={ccNewsTitle:s=>s,ccPlayerName:s=>s,ccBroadcast:tv}
 const fetch=async url=>({ok:true,headers:{get:()=>null},json:()=>data[url]||json(url)})
 class Clock extends Date{static now(){return Date.parse(time+':00+09:00')}}
 vm.runInNewContext(read('finder70.js'),{window,fetch,Date:Clock,AbortSignal})
 const finder=window.ccFinder70
 assert.equal(await finder.load(json('discovery-index.json')),0)
 const find=q=>finder.search(q,[])
 find.prepare=finder.prepare
 return find
}
test('legacy player fixture requires a unique match, ordered opponent, side, player and exact kickoff',()=>{
 const book={events:{old:playerEvent,'51':[stamp,'8655','8658','48','','블랙번 로버스 vs 버밍엄 시티','/match/?fixture=51']},teams:{'8658':['버밍엄 시티','birmingham-city']}}
 const r={t:stamp,a:'8655',b:'birmingham-city',names:['Blackburn','버밍엄 시티'],kr:[[1,'848102','백승호','버밍엄 시티',paik]]}
 const find=(id,...rows)=>tv.findRecord(book,id,new Map(rows.map((row,i)=>[String(51+i),row])))[0]
 assert.equal(find('old',r),'51')
 assert.equal(find('51',r),'51')
 assert.equal(find('old',r,r),undefined)
 for(const patch of [{a:r.b,b:r.a},{t:stamp.slice(0,-1)+'1'},{b:'100'}]){
  for(const id of ['old','51'])assert.equal(find(id,{...r,...patch}),undefined)
 }
 for(const patch of [{kr:[[1,'1','','','other']]},{names:['블랙번 유소년','버밍엄 시티']},{kr:[[0,'1','','',paik]]}]){
  assert.equal(find('old',{...r,...patch}),undefined)
 }
 assert.equal(find('51',{...r,b:'100'},r),undefined)
})
test('last night rolls over at 06:00 Seoul time, including the New Year, with no overlapping kickoffs',async()=>{
 const times=['2026-12-30T23:00','2026-12-31T17:59','2026-12-31T18:00','2027-01-01T00:00','2027-01-01T05:59','2027-01-01T06:00','2027-01-01T18:00']
 const setup=book=>times.forEach((t,i)=>{book.events[100+i]=event(100+i,t)})
 const before=await lookup(setup,'2027-01-01T05:59'),after=await lookup(setup,'2027-01-01T06:00')
 const dates=(find,q)=>Array.from(find(q),g=>g.stamp)
 assert.deepEqual(dates(before,'지난밤 해외파'),times.slice(0,1))
 for(const query of ['지난밤 해외파','한국 선수 어젯밤 경기','어제 밤 해외파','지난밤','12월 31일 밤 해외파']){
  assert.deepEqual(dates(after,query),times.slice(2,5),query)
 }
 assert.deepEqual(dates(before,'오늘 밤 해외파'),times.slice(2,5))
 assert.deepEqual(dates(after,'오늘 밤 해외파'),times.slice(6))
})
test('archived finals and live corrections keep the away player score in home-first order and out of public titles',async()=>{
 const source={t:stamp,a:'8655',b:'8658',names:['Blackburn','버밍엄 시티'],kr:[[1,'848102','백승호','버밍엄 시티',paik,'교체 출전']],
  stats:[[1,'848102','Paik',6.9,33,null,null,null,1,0]],state:'post',score:[0,3],source:'FotMob',u:'/matches/one#5837018'}
 const find=await lookup((book,r)=>{
  book.events={legacy:playerEvent}
  r.matches['5837018']=[stamp,'Blackburn vs 버밍엄 시티','Championship',['birmingham-city'],[paik]]
  r.finalTeams['5837018']=['8655','8658',[[1,paik]]]
  r.finals['5837018']=[0,2]
  r.appearances[paik]=[['5837018',stamp,'블랙번 로버스','EFL 챔피언십','교체',33,6.9,0,0,'8655']]
  r.appearanceScores[paik]={'5837018':[2,0,false]}
  r.clubHistory[paik]={'5837018':'버밍엄 시티'}
 },undefined,{'5837018':source})
 for(const word of ['지난밤 해외파','블랙번 버밍엄 결과','버밍엄 시티 vs 블랙번 로버스','지난밤 백승호 결과','백승호 블랙번']){
  const hit=find(word)[0]
  assert.match(hit.detail,/블랙번 로버스 0–2 버밍엄 시티.*교체 33분/)
  assert.ok(hit.sensitive)
  assert.doesNotMatch(hit.title+hit.category,/0–2|33분/)
 }
 assert.equal(find('지난밤 해외파')[0].url,'/match/?day=5837018')
 await find.prepare('지난밤 해외파')
 const corrected=find('지난밤 해외파')[0]
 assert.match(corrected.detail,/0–3.*1골/)
 assert.match(find('백승호 경기 결과')[0].detail,/0–3.*1골/)
 assert.equal(corrected.url,'/match/?day=5837018')
})
test('league opener, club opener, next fixture and preseason are independent',async()=>{
 const setup=(book,r)=>{
  book.events={100:event(100,'2027-02-07T08:00','프리시즌','샬럿 FC'),
   101:['2027-02-20T10:00','960720','722265','130','','인터 마이애미 vs 신시내티','/match/?fixture=101'],
   102:event(102,'2027-02-22T09:00'),103:event(103,'2027-03-07T12:00','130','밴쿠버')}
  r.competitions['130']=['2027',book.events[101][0]]
  r.profiles[son].league=['2026','MLS',31,7,15,2550,29,'2026-12-26']
  r.appearances[son]=[['11','2026-08-16T11:30','샌디에이고','MLS','선발',90,6.8,0,0,'1701119']]
 }
 const find=await lookup(setup)
 assert.equal(find('MLS 2027')[0].url,'/competitions/130/')
 assert.equal(find('2027년 MLS 개막전')[0].mid,'101')
 for(const q of ['손흥민 개막전','LAFC 개막전','손흥민 정규리그','2027 MLS 손흥민','손흥민 샌디에이고','손흥민 샌디에이고 일정']){
  assert.equal(find(q)[0].mid,'102',q)
 }
 assert.match(find('손흥민 샌디에이고')[1].url,/game=11$/)
 assert.equal(find('손흥민 다음 경기')[0].mid,'100')
 assert.deepEqual(Array.from(find('손흥민 프리시즌'),g=>g.mid),['100'])
 const inactive=await lookup((book,r)=>{setup(book,r);book.playerSince[son]='2027-03-01'})
 assert.ok(!inactive('손흥민 개막전').some(g=>g.mid))
})
test('season totals distinguish league and all official fixtures without borrowing another year',async()=>{
 const find=await lookup((book,r)=>{
  r.profiles[son]={years:[['2026',45,11,19],['2025',13,12,3]],league:['2026','MLS',31,7,15,2550,29,'2026-12-26']}
 })
 const all=find('손흥민 2026 골')[0]
 assert.ok(all.sensitive)
 assert.match(all.detail,/MLS 정규리그 7골.*공식전 합계 11골/)
 assert.equal(find('2026년 손흥민 MLS 도움')[0].detail,'MLS 정규리그 15도움')
 assert.equal(find('손흥민 2026 MLS')[0].detail,'MLS 정규리그 31경기 7골 15도움')
 assert.equal(find('손흥민 2025시즌 골')[0].detail,'공식전 합계 12골')
 assert.doesNotMatch(find('손흥민 2027 골')[0].detail,/\d골/)
})
test('individual defensive stats preserve verified zero, date and season and never assume missing values',async()=>{
 const find=await lookup((book,r)=>{
  r.appearances[kim]=[['22','2026-12-19T04:30','베르더 브레멘','분데스리가','선발',90,8.5,0,0,'8697'],
    ['21','2026-04-03T01:30','상대팀','분데스리가','선발',90,7,0,0,'1']]
  r.statFields=['tackles','interceptions','completed','passes','passPct']
  r.stats[kim]={'22':[3,0,76,84,90],'21':[null,null,3,4,75]}
  r.appearanceSeasons[kim]={'22':'2026/27','21':'2025/26'}
 })
 for(const q of ['김민재 태클','김민재 베르더 브레멘전 태클','김민재 2026/27 태클','2026-12-19 김민재 태클']){
  const hit=find(q)[0]
  assert.match(hit.detail,/태클 3회/)
  assert.ok(hit.sensitive&&hit.url.endsWith('game=22'))
 }
 assert.match(find('김민재 가로채기')[0].detail,/가로채기 0회/)
 assert.match(find('김민재 패스')[0].detail,/76\/84회 성공 \(90%\)/)
 assert.match(find('김민재 2025-26 패스')[0].detail,/3\/4회/)
 for(const q of ['김민재 2026-04-03 태클','김민재 2025/26 태클'])assert.doesNotMatch(find(q)[0].detail,/태클 \d회/)
})
