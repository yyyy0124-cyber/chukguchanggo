const {test}=require('node:test')
const assert=require('node:assert/strict')
const {summary,scenario,intervals}=require('../insights/analysis102.js')

test('starts use appearances, never count the bench or average unknown ratings as zero',()=>{
 const stats=summary([
  {status:'선발',minutes:88,goals:1,assists:1,rating:8},
  {status:'교체',minutes:5,goals:0,assists:null,rating:null},
  {status:'벤치',minutes:0,rating:0}
 ])
 assert.deepEqual(stats,{apps:2,starts:1,minutes:93,goals:1,assists:null,rate:50,rating:8,rated:1})
 assert.equal(summary([{status:'출전'}]).rate,null)
 assert.equal(summary([{status:'벤치'}]).rate,null)
})

test('update both teams and preserve ties without guessing the scoreline',()=>{
 const table={a:11,b:10,c:12,d:14}
 assert.deepEqual(scenario(table,'a','b',3),[14,1,2])
 assert.deepEqual(scenario(table,'a','b',1),[12,2,3])
 assert.deepEqual(scenario(table,'a','b',0),[11,4,4])
 assert.equal(scenario(table,'a','z',1),undefined)
 assert.deepEqual(table,{a:11,b:10,c:12,d:14})
})

test('substitutions compare equal windows and omit unknown ordering, added time and incomplete feeds',()=>{
 const row={complete:true,state:'in',clock:'64′',events:[[60,0,1,'교체','A','B'],[45,1,0,'교체','C','D']],
  shots:[[0,0,0,56],[0,0,0,57],[1,0,0,59],[0,0,0,60],[1,0,0,61],[1,0,0,62],[1,0,0,63,'',0,2],[1,0,0,64]]}
 const out=intervals(row)
 assert.equal(out.length,1)
 assert.equal(out[0].span,3)
 assert.deepEqual(out[0].counts,[[1,0],[1,2]])
 assert.equal(intervals({...row,state:'post'})[0].span,15)
 for(const x of [{complete:false},{fastSource:'backup'},{shots:[]},{clock:'60′'},{state:'pre'}])
  assert.deepEqual(intervals({...row,...x}),[])
})

test('player and club snapshots expose only recorded samples and routable matches',()=>{
 const players=require('../records/analysis102/players.json')
 const clubs=require('../records/analysis102/clubs.json')
 assert.ok(players['lee-kang-in']&&Object.keys(clubs).length>100)
 for(const p of Object.values(players)){
  assert.ok(p.games.length<=10)
  assert.ok(p.games.every((g,i)=>!i||g.date<p.games[i-1].date))
  if(p.peers)assert.equal(p.peers.filter(r=>r[4]).length,1)
 }
 for(const [id,d] of Object.entries(clubs)){
  if(d.rank)assert.equal(d.rank[2],d.points[id])
  assert.ok([0,11].includes(d.xi.length))
  for(const [t,,,url,,opp] of d.schedule){
   assert.match(t,/^\d{4}-\d\d-\d\dT\d\d:\d\d$/)
   assert.match(url,/^\/match\/\?/)
   if(opp)assert.ok(opp in d.points&&id!==opp)
  }
 }
})
