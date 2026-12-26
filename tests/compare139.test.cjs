const {test}=require('node:test')
const assert=require('node:assert/strict')
const {roster,selection,parse,href,historyFor,tally,cell,positionRows,per90}=require('../players/compare/metrics139.js')
const people=roster(require('../players/overseas.json').players,require('../players/atlas/pool.json').players)
const p=people.find(p=>p.id==='lee-kang-in')
const q=new URLSearchParams('left=son-heung-min&right=lee-kang-in&third=kim-min-jae&fourth=hwang-hee-chan')
test('comparison links preserve both order and the two independent filters',()=>{
 const side=selection(people,q)
 assert.deepEqual(side.map(p=>p.id),[...q.values()])
 for(const count of [0,5,10])for(const rate of [false,true]){
  const url=new URL(href(side,{count,rate}),'https://cc.test')
  assert.deepEqual(selection(people,url.searchParams),side)
  assert.deepEqual(parse(url.searchParams),{count,rate})
 }
 assert.equal(href(side.slice(0,2),{count:0,rate:true}),'/players/compare/?left=son-heung-min&right=lee-kang-in&mode=90')
 const dup=new URLSearchParams('left=lee-kang-in&right=lee-kang-in&third=lee-kang-in&fourth=%3Chtml%3E')
 assert.deepEqual(selection(people,dup).map(p=>p.id),['lee-kang-in','son-heung-min'])
})
test('a missing score, zero minutes and incomplete ratings are not valid rates',()=>{
 const games=[
  {status:'선발',minutes:90,goals:1,assists:1,rating:8.1,score:'1–0'},
  {status:'교체',minutes:30,goals:0,assists:null,rating:null,score:'1–1'},
  {status:'벤치',minutes:0,goals:0,assists:0,rating:null,score:'3–0'}
 ]
 const result=tally(p,games,5)
 assert.equal(result.minutes,120)
 assert.equal(result.rating,8.1)
 assert.equal(result.rated,1)
 assert.equal(result.apps,2)
 assert.equal(result.assists,null)
 assert.equal(result.points,null)
 assert.equal(result.full,1)
 assert.equal(result.clean,1)
 assert.equal(cell(result,'goals',true),'0.75')
 assert.equal(cell(result,'assists',true),'—')
 assert.equal(per90(0,0),null)
 assert.equal(per90(null,90),null)
 assert.equal(per90(0,90),0)
 assert.equal(tally(p,[],10).goals,null)
 assert.equal(tally(p,[games[2]],5).apps,0)
 assert.equal(tally(p,[{...games[0],status:'출전'}],5).starts,null)
})
test('only plays with measured events contribute to the position metrics',()=>{
 const games=[
  {status:'선발',minutes:90,passes:50,completed:47,chances:2,shots:1,score:'2–0'},
  {status:'선발',minutes:90,passes:30,completed:25,chances:1,shots:0,score:'2–1'},
  {status:'교체',minutes:20,score:'3–0'}
 ]
 const s=tally(p,games,10)
 const lookup=(pos,key)=>positionRows({pos},s,true).find(r=>r[0]===key)
 assert.deepEqual(lookup('MF','패스 성공률'),['패스 성공률','90%',2])
 assert.deepEqual(lookup('MF','기회 창출 / 90분'),['기회 창출 / 90분','1.5',2])
 assert.deepEqual(lookup('DF','팀 무실점'),['팀 무실점','1회',2])
 assert.deepEqual(lookup('FW','슈팅 / 90분'),['슈팅 / 90분','0.5',2])
})
test('published season numbers are not replaced by cup results or by another player',()=>{
 const record=require('../records/players/lee-kang-in/games135.json')
 const history=historyFor(p,record)
 const wrong=historyFor(p,{...record,id:'son-heung-min'})
 assert.ok(history.length>=10&&wrong.length<=5)
 const all=tally(p,history,0)
 assert.equal(all.goals,p.goals)
 assert.equal(all.assists,p.assists)
 assert.equal(all.minutes,p.minutes)
 assert.equal(tally(p,history,10).games.length,10)
 assert.equal(tally(p,history,5).games.length,5)
 assert.equal(history.length,new Set(history.map(g=>g.date)).size)
 for(const item of people){
  const games=historyFor(item,null)
  for(const count of [0,5,10]){
   const s=tally(item,games,count)
   for(const key of ['goals','assists','points'])assert.ok(!/NaN|Infinity/.test(cell(s,key,true)))
  }
 }
})

test('international player records require the same squad and all five source appearances',()=>{
 const core=require('../players/overseas.json').players
 const pool=require('../players/atlas/pool.json').players
 const international=require('../records/international139.json')
 const all=roster(core,pool,international)
 for(const item of all){
  const record=item.international?null:require('../records/players/'+item.id+'/games135.json')
  const games=historyFor(item,record)
  assert.ok(games.every((g,i)=>!i||games[i-1].date>g.date))
  if(item.international&&item.appearancesOnly)assert.ok(games.length<=5)
  const recent=tally(item,games,10)
  assert.equal(recent.games.length,Math.min(games.length,10))
  assert.equal(recent.starts==null||recent.starts<=recent.apps,true)
 }
 const person=pool.find(p=>!p.kr&&p.recent.length===5)
 const stale={...person,profile:{...person.profile,team:'different'}}
 const player=roster(core,[stale],international).at(-1)
 assert.equal(player.appearancesOnly,true)
 assert.equal(historyFor(player).length,5)
})
