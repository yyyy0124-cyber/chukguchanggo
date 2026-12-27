const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path')
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8')
const json=file=>JSON.parse(read(file))
const clubs='/records/analysis102/clubs.json',extra='/teams/data41/overseas166.json',book='/teams/data41/subscriptions/index.json'
const today='2026-12-27'
const unrelated=[{title:'첼시',url:'/teams/chelsea/',kind:'club'}]
async function setup(overrides={}){
 const calls=[],window={ccNewsTitle:s=>s,ccPlayerName:s=>s,ccBroadcast:require('../pulse/broadcast.js')}
 const fetch=async url=>{
  calls.push(url)
  return {ok:overrides[url]!==false,headers:{get:()=>null},json:()=>overrides[url]||json(url)}
 }
 class Clock extends Date{static now(){return Date.parse(today+'T14:35:00+09:00')}}
 vm.runInNewContext(read('finder70.js'),{window,fetch,AbortSignal,Date:Clock})
 const api=window.ccFinder70
 assert.equal(await api.load(json('discovery-index.json')),0)
 async function find(term,base=[]){
  await api.prepare(term)
  return api.search(term,base)
 }
 return {find,calls,api}
}
test('league aliases stay distinct across countries, levels, youth teams and ranking types',async()=>{
 const {find,calls}=await setup()
 for(const [code,phrases] of [
  [47,['EPL','PL','프리미어리그']], [87,['라리가','프리메라리가']],
  [61,['프리메이라리가','포르투갈 리그','Liga Portugal']], [9084,['프리미어리그 2','PL2','Premier League 2']],
  [71,['쉬페르리그','튀르키예 리그']], [38,['오스트리아 분데스리가']],
  [54,['분데스리가']], [146,['2. 분데스리가','독일 2부 리그']], [208,['독일 3부','3. Liga']]
 ]){
  for(const phrase of phrases){
   const rows=await find(phrase+' 순위표',unrelated)
   assert.deepEqual(Array.from(rows,r=>r.url),['/competitions/'+code+'/#standings'],phrase)
  }
 }
 assert.ok(!calls.includes(extra)&&!calls.includes(clubs))
 for(const q of ['프리미어리그 3 순위','프리미어리그 2 득점 순위','맨유 라리가 순위','맨유 PL2 순위','이강인 순위']){
  assert.ok(!(await find(q)).some(r=>r.url.includes('#standings')),q)
 }
})
test('club aliases select that club in the standings with dated and spoiler-safe points',async()=>{
 const {find,calls}=await setup({[clubs]:{
  9825:{slug:'arsenal',league:'프리미어리그',rankDay:today,rank:[1,16,37]},
  10260:{slug:'man-utd',league:'프리미어리그',rankDay:today,rank:[20,16,11]}
 }})
 for(const [team,points,queries] of [
  ['arsenal',37,['아스널 순위','아스날 현재 순위','거너스 리그 순위','EPL 아스널 순위']],
  ['man-utd',11,['맨유 순위','순위 맨유','맨유 몇 위야?','맨유 EPL 순위','맨체스터 유나이티드 순위표','MUFC 순위']]
 ]){
  for(const query of queries){
   const [first,second]=await find(query,unrelated)
   assert.equal(first.url,'/competitions/47/?team='+team+'#standings',query)
   assert.ok(first.detail.includes('승점 '+points)&&first.detail.includes('12.27 기준'))
   assert.equal(first.sensitive,true)
   assert.equal(second.url,'/teams/'+team+'/')
  }
 }
 assert.equal(calls.filter(p=>p===clubs).length,1)
 assert.ok(!calls.includes(extra))
})
test('missing, old or mismatched data cannot supply points or cause a retry loop',async()=>{
 for(const data of [false,{9825:{slug:'man-utd',league:'프리미어리그',rank:[1,10,30],rankDay:today}},
                    {9825:{slug:'arsenal',league:'프리미어리그',rank:[2,8,20],rankDay:'2026-10-01'}}]){
  const {api,find}=await setup({[clubs]:data})
  const top=(await find('아스널 순위'))[0]
  assert.equal(top.url,'/competitions/47/?team=arsenal#standings')
  assert.doesNotMatch(top.detail,/승점|\d+위/)
  assert.equal(api.needs('아스널 순위'),false)
 }
})
test('the full overseas tables open their own teams, with or without a club profile',async()=>{
 const tables=json(extra)
 const newest=new Map()
 for(const t of Object.values(tables)){
  if(!newest.has(t.league)||newest.get(t.league).day<t.day)newest.set(t.league,t)
 }
 const fixtures=Object.fromEntries(Array.from(newest.values(),t=>[t.id,{...t,day:today}]))
 const {find}=await setup({[extra]:fixtures})
 for(const [code,table] of newest){
  for(const [rank,id,name,played,,,,,pts] of table.table){
   const target=table.links[id]||id
   const phrase=name+' 순위'
   const top=(await find(phrase))[0]
   assert.equal(top?.url,'/competitions/'+code+'/?team='+target+'#standings',phrase)
   if(played)assert.ok(top.detail.includes(rank+'위 · 승점 '+pts),phrase)
  }
 }
 const u21=tables['brentford-u21'].table.find(row=>row[2]==='맨체스터 유나이티드 U21')
 if(u21)assert.equal((await find('맨유 U21 순위'))[0].url,'/competitions/9084/?team='+u21[1]+'#standings')
 assert.equal((await find('브렌트퍼드 순위'))[0].url,'/competitions/47/?team=brentford#standings')
})
test('natural football queries stay within the Korean time window and retain the date on empty results',async()=>{
 const data=json(book)
 data.events={};data.aliases={};data.clubFixtures=[]
 for(const [id,t,flag=''] of [[1,'27T23:59'],[2,'28T00:00'],[3,'28T05:59'],[4,'28T06:00'],[5,'28T03:00','postponed'],[6,'28','pending']]){
  data.events[id]=['2026-12-'+t,'9825','10260','47',flag,'아스널 vs 맨유','/match/?fixture='+id]
 }
 const {find}=await setup({[book]:data})
 for(const q of ['내일 새벽 축구','내일 새벽에 축구 뭐 있어?','내일 새벽에 하는 축구 경기','내일 새벽 축구 중계','12월 28일 새벽 경기 일정','내일 새벽 해외축구 보여줘']){
  assert.deepEqual(Array.from(await find(q,unrelated),r=>r.mid),['2','3'],q)
 }
 assert.deepEqual(Array.from(await find('내일 아침 축구'),r=>r.mid),['4'])
 const empty=await find('모레 새벽 축구',unrelated)
 assert.equal(empty.length,1)
 assert.equal(empty[0].url,'/watch/?date=2026-12-29')
 assert.match(empty[0].category,/12-29 새벽/)
 assert.match(empty[0].detail,/등록된 경기/)
})
