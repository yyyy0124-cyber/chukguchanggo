const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8')
const data=file=>JSON.parse(read(file))
const api=require('../pulse/broadcast.js')

async function load(overrides={},saved=false){
 const window={ccNewsTitle:s=>s,ccPlayerName:s=>s,ccBroadcast:api}
 const fetch=async url=>({ok:true,headers:{get:()=>saved?'1':null},json:async()=>overrides[url]||data(url.slice(1))})
 class Clock extends Date{static now(){return Date.parse('2026-12-21T15:35:00Z')}} // 00:35 KST
 vm.runInNewContext(read('finder70.js'),{window,fetch,Date:Clock,AbortSignal})
 assert.equal(await window.ccFinder70.load(data('discovery-index.json')),0)
 return q=>window.ccFinder70.search(q,[])
}
test('every generated player, club and head-to-head page can be reached by name',async()=>{
 const find=await load(),index=data('records/finder105.json')
 for(const [id,[name]] of Object.entries(index.players)){
  assert.equal(find(name+' 경기 기록')[0]?.url,'/records/appearances/'+id+'/',name)
 }
 for(const [slug,[name]] of Object.entries(index.clubs)){
  assert.equal(find(name+' 일정')[0]?.url,'/records/schedule/'+slug+'/',name)
 }
 for(const key of Object.keys(index.duels)){
  const query=key.split('--').reverse().map(k=>index.clubs[k][0]).join(' vs ')+' 상대 전적'
  assert.equal(find(query)[0]?.url,'/records/duels/'+key+'/',query)
 }
 assert.equal(find('손흥민 최근 5경기')[0].url,'/records/appearances/son-heung-min/')
 assert.equal(find('황인범의 출전 시간')[0].url,'/records/appearances/hwang-in-beom/')
 assert.equal(find('Kang-in Lee stats')[0].url,'/records/appearances/lee-kang-in/')
 assert.equal(find('손흥밍 기록')[0].correction,'손흥민')
 assert.equal(find('ㅇㄱㅇ 기록')[0].url,'/records/appearances/lee-kang-in/')
 assert.equal(find('이강인 기사').some(r=>r.kind==='record'),false)
 const results=find('맨유')
 assert.equal(new Set(results.map(r=>r.url)).size,results.length)
})
test('first team and U21 queries keep separate schedules and head-to-head records',async()=>{
 const find=await load()
 for(const q of ['브렌트퍼드 일정','Brentford schedule','ㅂㄹㅌㅍㄷ 일정']){
  assert.equal(find(q)[0]?.url,'/records/schedule/brentford/',q)
 }
 for(const q of ['브렌트퍼드 U21 일정','브렌트퍼드U21 일정','브렌트포드 U21 일정','브렌트퍼드 21세 이하 일정','Brentford U21 schedule','brentford-u21 일정']){
  assert.equal(find(q)[0]?.url,'/records/schedule/brentford-u21/',q)
 }
 assert.equal(find('브렌트퍼드 vs 아스널 상대 전적')[0]?.url,'/records/duels/arsenal--brentford/')
 assert.equal(find('브렌트퍼드 U21 vs 아스널 상대 전적')[0]?.url,'/teams/compare/?left=brentford-u21&right=arsenal')
})
test('Korean dates, withdrawn games, changes of kickoff and unverified listings',async()=>{
 const book=data('teams/data41/subscriptions/index.json')
 const home=book.players['lee-kang-in']
 const game=(t,id,state='')=>[t,home,'8611','Test',state,'홈 vs 원정','/match/?fixture='+id]
 book.events={
  '100':game('2026-12-22T01:00',100,'cancelled'),
  '101':game('2026-12-22T02:30',101),
  '102':game('2026-12-23T03:30',102)
 }
 const listing=(time,type)=>[time,type,'spotv','https://spotv.net/tv','2026-12-21T10:00','홈 vs 원정']
 const rules={matches:{101:listing('2026-12-22T02:30','official'),102:listing('2026-12-23T03:00','official')},competitions:[]}
 const input={'/teams/data41/subscriptions/index.json':book,'/watch/listings.json':rules}
 const find=await load(input)
 const first=find('이강인 오늘 경기 몇시')[0]
 assert.match(first.category,/2026-12-22 02:30/)
 assert.match(first.detail,/중계 확정 · SPOTV NOW/)
 assert.match(find('내일 이강인 중계')[0].detail,/중계 미확인/)
 assert.equal(find('이강인 일정').some(x=>x.mid==='100'),false)
 const cached=await load(input,true)
 assert.doesNotMatch(cached('이강인 오늘 경기 몇시')[0].detail,/중계 확정/)
 assert.ok(cached('이강인 오늘 경기 몇시')[0].saved)
})
