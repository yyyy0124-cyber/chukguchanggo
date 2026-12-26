'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const tv=require('../pulse/broadcast.js')
const {importListings}=require('../_editorial/broadcast107.cjs')
const t='2026-12-29T05:45',pair='FC 포르투 vs CD 나시오날',now=tv.kick('2026-12-28T19:00')
const home='pf170e796cbcf50e6ce',away='pdc2cc3f967b3e8cdf6'
const people=[{id:'hwang-in-beom',name:'황인범'},{id:'song-min-kyu',name:'송민규'}]
const rec={t,a:'9773',b:'10214',names:pair.split(' vs ')}
const source='https://www.spotvnow.co.kr/football/schedule'
const listing=[t,'official','spotv',source,'2026-12-28T18:10',pair,'paid']
function fixture(){
 return {leagues:{},players:{'hwang-in-beom':'9773','song-min-kyu':'10214'},
  teams:{9773:['FC 포르투','porto'],10214:['CD 나시오날','nacional']},
  events:{
   [away]:[t,'10214','','프리메이라리가','',pair,'/match/?player=song-min-kyu&date=2026-12-29'],
   [home]:[t,'9773','','프리메이라리가','',pair,'/match/?player=hwang-in-beom&date=2026-12-29'],
   3456:[t,'1','2','프리메이라리가','','별개 홈 vs 별개 원정','/match/?game=3456']
  }}
}
test('Both players, clubs and the live match share one calendar key without merging other simultaneous games',()=>{
 const d=fixture(),book=tv.compile(d,{matches:{[away]:listing}},people)
 assert.equal(tv.select(d,book,{view:'week'},now).length,2)
 assert.deepEqual(tv.fixtureIds(d,away),[home,away])
 assert.deepEqual(tv.fixtureIds({...d,teams:undefined},away),[home,away])
 assert.deepEqual(tv.fixtureIds(d,'5887722',rec),[home,away,'5887722'])
 assert.deepEqual(tv.fixtureIds(d,5887722,{...rec,a:'porto',b:'nacional'}),[home,away,'5887722'])
 for(const bad of [{...rec,names:[...rec.names].reverse()},{...rec,b:'9'},{...rec,t:'2026-12-29T06:00'}]){
  assert.deepEqual(tv.fixtureIds(d,5887722,bad),['5887722'])
 }
 assert.equal(tv.resolve(d,'5887722',t,pair),home)
 assert.equal(tv.resolve(d,null,t,null,'song-min-kyu'),home)
 assert.equal(tv.resolve(d,away,t,pair),home)
 assert.strictEqual(book.get(home),book.get(away))
 for(const p of people){
  const [row]=tv.select(d,book,{view:'week',type:'paid',player:p.id,mine:true,clubs:new Set([d.players[p.id]]),leagues:[]},now)
  assert.equal(row.id,home)
  assert.deepEqual(row.ids,[home,away])
  assert.deepEqual(row.info.names,['황인범','송민규'])
  assert.equal(row.info.matchup,'황인범 vs 송민규')
 }
})
test('Repeated feeds of the same player are not a head-to-head or two games',()=>{
 const d=fixture()
 d.events[away]=[...d.events[home]]
 const rows=tv.select(d,tv.compile(d,{},people),{view:'week',player:'hwang-in-beom'},now)
 assert.equal(rows.length,1)
 assert.deepEqual(rows[0].info.names,['황인범'])
 assert.equal(rows[0].info.matchup,undefined)
})
test('Calendar and broadcast filters share saved matches and per-game exclusions across aliases',()=>{
 const {collect}=require('../pulse/planner.js')
 const d=fixture(),selection=new Map([[away,true]])
 const picks={has:(ids,fallback)=>selection.get(ids.find(id=>selection.has(id)))??fallback}
 const guide=tv.compile(d,{},people)
 function check(expected,clubs=[],players=[],comps=[]){
  const {rows,subscribed}=collect(d,{picks,clubs,players,comps})
  assert.deepEqual(rows.map(r=>r.id),expected)
  const f={picks,view:'week',mine:true,clubs:subscribed,leagues:comps}
  const games=tv.select(d,guide,f,now)
  assert.deepEqual(games.map(g=>g.id),expected)
  assert.deepEqual(games.map(g=>g.inherited),rows.map(r=>r.inherited))
  return {subscribed,f}
 }
 assert.equal(check([home]).subscribed.size,0)
 selection.clear()
 check([home],['nacional'])
 check([home],[],['song-min-kyu'])
 selection.set(home,false)
 check([],['porto'])
 check([],[],['song-min-kyu'])
 const {f}=check(['3456'],['porto'],['song-min-kyu'],['프리메이라리가'])
 assert.equal(tv.select(d,guide,{...f,mine:false},now).length,2)
 assert.equal(tv.select(d,guide,{...f,player:'song-min-kyu'},now).length,0)
 selection.set('3456',true)
 check(['3456'])
 const moved=fixture()
 moved.events[3456][0]='2026-12-30T22:00'
 assert.equal(collect(moved,{picks,clubs:[],players:[],comps:[]}).rows[0].date,'2026-12-30')
 assert.equal(tv.select(moved,tv.compile(moved,{},people),{picks,view:'week',mine:true},now)[0].t,'2026-12-30T22:00')
})
test('Ambiguous ordering, unrelated IDs, invalid owner, moved fixtures and different leagues stay separate',()=>{
 for(const [index,value] of [[0,'2026-12-29T05:40'],[3,'유럽대항전'],[4,'cancelled'],[5,'CD 나시오날 vs FC 포르투'],[6,'/match/?player=hwang-in-beom&date=2026-12-29']]){
  const d=fixture()
  d.events[away][index]=value
  assert.deepEqual(tv.fixtureIds(d,home),[home])
 }
 const d=fixture()
 d.events={'10':d.events[home],'11':d.events[away]}
 assert.deepEqual(tv.fixtureIds(d,10),['10'])
 assert.equal(tv.resolve(d,null,t,pair),undefined)
})
test('A single official schedule can confirm both sides; old watches fire and migrate once',()=>{
 const d=fixture(),initial={competitions:[],matches:{}}
 const hit={key:'spottable',provider:'spotv',teams:rec.names,t,start:t,free:true}
 const next=importListings(d,initial,[hit],now,{spottable:['2026-12-28','2026-12-30']})
 assert.equal(next.matches[home][1],'official')
 assert.deepEqual(Object.keys(next.matches),[home])
 assert.equal(next.reviews[home].status,'matched')
 const guide=tv.compile(d,next,people)
 assert.equal(guide.get(away).access,'free')
 const tvState={pair,t,value:tv.observed({type:'unknown'})}
 const subs={[home]:{...tvState},[away]:{...tvState}}
 assert.equal(tv.changesFor(d,guide,subs,now).length,1)
 assert.deepEqual(Object.keys(subs),[home])
 assert.equal(tv.changesFor(d,guide,subs,now).length,0)
 const old={[away]:{...tvState}}
 assert.equal(tv.changesFor(d,guide,old,now).length,1)
 assert.deepEqual(Object.keys(old),[home])
 const withdrawal=[t,'withdrawn','spotv',source,'2026-12-28T19:10',pair]
 for(const status of ['withdrawn','unlisted']){
  const locked={competitions:[],matches:{[away]:[t,status,'spotv',source,'2026-12-28T18:35',pair]}}
  assert.equal(importListings(d,locked,[hit],now),locked)
 }
 const updated=tv.compile(d,{matches:{[home]:listing,[away]:withdrawal}},people)
 assert.equal(updated.get(home).withdrawn,true)
 assert.equal(tv.changesFor(d,updated,old,now).length,1)
 assert.equal(tv.changesFor(d,updated,old,now).length,0)
})
test('Search lists one matchup, keeps the other simultaneous match and preserves each player link',async()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path')
 const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8')
 const d=fixture()
 d.players['son-heung-min']='1'
 d.teams['1']=['다른 홈','']
 d.teams['2']=['다른 원정','']
 const rules={competitions:[],matches:{[away]:listing}}
 const overrides={'/teams/data41/subscriptions/index.json':d,'/watch/listings.json':rules}
 const window={ccNewsTitle:s=>s,ccPlayerName:s=>s,ccBroadcast:tv}
 const fetch=async url=>({ok:true,headers:{get:()=>null},json:()=>overrides[url]||JSON.parse(read(url))})
 class Clock extends Date{static now(){return now}}
 vm.runInNewContext(read('finder70.js'),{window,fetch,Date:Clock,AbortSignal})
 const api=window.ccFinder70
 assert.equal(await api.load(JSON.parse(read('discovery-index.json'))),0)
 const base=[away,home].map(key=>({kind:'match',title:pair,url:d.events[key][6]}))
 const result=api.search('내일 새벽 해외파 경기',base)
 assert.equal(result.length,2)
 const game=result.find(row=>row.mid===home)
 assert.equal(game.title,'황인범 vs 송민규 맞대결')
 assert.equal(game.url,d.events[home][6])
 assert.match(game.detail,/유료/)
 assert.ok(result.some(row=>row.mid==='3456'&&row.title.includes('손흥민')))
 for(const [key,name] of [[home,'황인범'],[away,'송민규']]){
  const results=api.search(name+' 다음 경기',base)
  assert.equal(results[0].url,d.events[key][6])
  assert.equal(results.filter(row=>row.url.startsWith('/match/?player=')).length,1)
  assert.match(results[0].detail,/유료/)
 }
})
