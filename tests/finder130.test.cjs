const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path')
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8')
const json=file=>JSON.parse(read(file))
const guide=require('../pulse/broadcast.js')
const schedule='/teams/data41/subscriptions/index.json',answers='/records/finder105.json'
async function finder(overrides={},time='2026-12-26T15:00:00+09:00'){
 const window={ccNewsTitle:s=>s,ccPlayerName:s=>s,ccBroadcast:guide}
 const fetch=async url=>{
  if(overrides[url]===null)throw Error('offline')
  return {ok:true,headers:{get:()=>null},json:()=>overrides[url]||json(url)}
 }
 class Clock extends Date{static now(){return Date.parse(time)}}
 vm.runInNewContext(read('finder70.js'),{window,fetch,Date:Clock,AbortSignal})
 const errors=await window.ccFinder70.load(json('discovery-index.json'))
 assert.equal(errors,Object.values(overrides).filter(x=>x===null).length)
 return q=>window.ccFinder70.search(q,[])
}
test('published season totals and recent ratings link to the correct player and match',async()=>{
 const find=await finder(),index=json(answers)
 const profiles=json('records/reports127.json').players
 const careers=json('teams/data41/season47/careers.json')
 const scopes=json('records/season135.json').players
 assert.equal(profiles.length,Object.keys(index.profiles).length)
 for(const p of profiles){
  const {season,recent}=index.profiles[p.id]
  const lines=careers[p.id].rows.filter(([s])=>s.replace(/^(\d{4})\/\d\d(\d\d)$/,'$1/$2')===p.season)
  const tally=i=>lines.every(r=>Number.isInteger(r[i])&&r[i]>=0)?lines.reduce((n,r)=>n+r[i],0):null
  const seasonRow=find(p.name+' 이번 시즌 골')[0]
  const current=scopes[p.id].scope163
  const {years}=index.profiles[p.id]
  if(lines.length)assert.deepEqual(years.find(r=>r[0]===p.season),[p.season,tally(2),tally(3),tally(4)])
  assert.deepEqual(season,[current.period.split('@')[1].replace('/20','/'),...current.all.numbers,current.day])
  if(current.all.numbers[0]!=null){
   assert.equal(seasonRow.url,'/records/players/'+p.id+'/#goals')
   assert.ok(seasonRow.sensitive)
   if(season[2]!=null)assert.ok(seasonRow.detail.startsWith(season[2]+'골'))
  }else{
   assert.match(seasonRow.detail,/미확인/)
  }
  assert.deepEqual(recent,p.games.map(g=>[g.id,g.date,g.opponent,g.stats.rating??null]))
  if(!recent.length)continue
  const rating=find(p.name+' 최근 평점')[0]
  const rated=recent.filter(r=>r[3]>0&&r[3]<=10)
  const latest=rated[0]||recent[0]
  assert.equal(rating.url,'/players/analysis/?player='+p.id+'&game='+latest[0])
  assert.ok(rating.sensitive)
  if(!rated.length)assert.match(rating.detail,/미제공/)
  else assert.ok(rating.detail.startsWith('평점 '+latest[3]))
 }
})
test('head-to-head order follows the query, scores follow the home team and links match the ledger',async()=>{
 const find=await finder(),index=json(answers)
 const archive=json('records/duels104.json'),games=json('match/games.json'),leagues={}
 for(const [key,[date,host,x,y,w,d,l,mid]] of Object.entries(index.meetings)){
  const [first,second]=key.split('--')
  const query=id=>index.clubs[id][0]
  const row=find(query(second)+' vs '+query(first)+' 상대 전적')[0]
  assert.ok(row.sensitive)
  assert.ok(row.detail.includes(l+'승 '+d+'무 '+w+'패'),key)
  assert.ok(row.detail.includes(date)&&row.detail.includes(x+'–'+y),key)
  let scores
  if(mid){
   assert.equal(row.url,'/match/?game='+mid+'#h2h')
   const [day,a,b,score,code]=games[mid]
   assert.equal([a,b].sort().join('--'),key)
   const detail=(leagues[code]??=json('match/'+code+'.json'))[mid]
   scores=detail.h.map(([t,home,n,m])=>[t,home?a:b,n,m])
   if(score.length)scores.unshift([day.slice(0,10),a,...score])
  }else{
   assert.equal(row.url,'/records/duels/'+key+'/')
   scores=Object.entries(archive[key]).map(([t,r])=>[t,...r])
  }
  scores.sort(([a],[b])=>b.localeCompare(a))
  scores=scores.slice(0,10)
  assert.deepEqual(scores[0],[date,host,x,y],key)
  assert.equal(scores.length,w+d+l,key)
  assert.equal(scores.filter(([,home,n,m])=>n!==m&&(home===first)===(n>m)).length,w,key)
  assert.equal(scores.filter(([,,n,m])=>n===m).length,d,key)
 }
})
test('Korean dayparts, calendar rollover, cancelled games, one match per club, no substitution on empty dates',async()=>{
 const book=json(schedule)
 const home=book.players['son-heung-min']
 const event=(id,t,flag='')=>[t,home,'','test',flag,'홈 vs 원정','/match/?fixture='+id]
 book.events={
  100:event(100,'2027-01-02T06:00'),101:event(101,'2027-01-02T00:00'),102:event(102,'2027-01-02T05:59'),
  103:event(103,'2027-01-01T23:59','postponed'),104:event(104,'2027-01-01T23:30','cancelled')
 }
 book.players['lee-kang-in']=home
 const find=await finder({[schedule]:book},'2027-01-01T22:45:00+09:00')
 for(const term of ['내일 새벽 해외파','1월 2일 새벽 해외파 경기','해외파 2027.01.02 새벽 일정']){
  const hits=find(term)
  assert.equal(hits.length,2,term)
  assert.equal(hits[0].mid,'101')
  assert.equal(hits[1].mid,'102')
  assert.ok(hits[0].title.includes('이강인')&&hits[0].title.includes('손흥민'))
 }
 assert.equal(find('손흥민 다음 경기')[0].url,'/match/?fixture=101')
 assert.equal(find('이번 주 새벽 해외파').length,2)
 assert.equal(find('다음 주 새벽 해외파')[0].url,'/watch/?date=2027-01-04')
 assert.match(find('손흥민 경기 어디서 봐')[0].detail,/중계 미확인/)
 assert.equal(find('손흥민 1월 2일 경기')[0].category.includes('00:00'),true)
 assert.equal(find('오늘 새벽 해외파')[0].url,'/watch/?date=2027-01-01')
 assert.equal(find('2월 30일 새벽 해외파').length,0)
 assert.doesNotMatch(find('오늘 손흥민 경기')[0].category,/2027-01-02/)
})
test('missing ratings are not zeros, missing schedules do not suppress stats or invent confirmed broadcasts',async()=>{
 const index=json(answers)
 index.profiles['kim-min-jae'].recent=[['121','2026-12-26','상대 A',null],['120','2026-12-20','상대 B',8.4]]
 index.profiles['hwang-hee-chan'].season=['2026/27',12,0,0,'2026-12-26']
 const find=await finder({[answers]:index,[schedule]:null})
 assert.match(find('김민재 최근 평점')[0].detail,/8.4/)
 assert.match(find('김민재 오늘 평점')[0].detail,/미제공/)
 assert.match(find('황희찬 이번 시즌 몇 골이야')[0].detail,/^0골/)
 assert.match(find('오늘 새벽 해외파')[0].detail,/확인 중/)
 assert.doesNotMatch(find('이강인 중계')[0].detail,/중계 확정/)
})
