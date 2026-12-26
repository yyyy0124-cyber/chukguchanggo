'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const {compact,groups,lookup,kst,due}=require('../pulse/remind.js')
const planner=require('../pulse/planner.js'),guide=require('../pulse/broadcast.js')
const t='2026-12-29T05:45',kick=kst(t),title='FC 포르투 vs CD 나시오날'
const home='pf170e796cbcf50e6ce',away='pdc2cc3f967b3e8cdf6'
const feed={players:{yellow:'9773',blue:'10214'},leagues:{},teams:{9773:['FC 포르투','porto'],10214:['CD 나시오날','nacional']},
 events:{[home]:[t,'9773','','a','',title,'/match/?player=yellow&date=2026-12-29'],
         [away]:[t,'10214','','a','',title,'/match/?player=blue&date=2026-12-29'],
         3456:[t,'13','15','b','','다른 홈 vs 다른 원정','/match/?game=3456']}}
const r={t,a:'9773',b:'10214',names:title.split(' vs ')}
test('An existing reminder owns both player cards and the live ID with or without a lineup feed',()=>{
 const a={kick,title,os:true,lead:10}
 const stored={[home]:a,[away]:{...a,os:false,sent:kick,lead:60},5887722:{...a,lineup:true},3456:{...a,title:'다른 홈 vs 다른 원정'}}
 for(const records of [{},{5887722:r}]){
  const result=compact(stored,groups(feed,stored,guide,records))
  assert.deepEqual(Object.keys(result),['3456',home])
  assert.equal(result[home].os,false)
  assert.equal(result[home].lead,60)
  assert.equal(result[home].lineup,true)
  assert.equal(due(result[home],kick-300000),false)
  assert.equal(due(result[3456],kick-300000),true)
  assert.equal(lookup(result,'5887722',r,feed,guide),home)
  assert.equal(lookup(result,'5887722',{...r,t:'2026-12-30T05:45'},feed,guide),undefined)
  assert.deepEqual(compact(result,groups(feed,result,guide,records)),result)
 }
})
test('A shared fixture does not conflict with itself or lose its player filter',()=>{
 for(const players of [['yellow','blue'],['blue'],['yellow']]){
  const {rows}=planner.collect(feed,{clubs:[],players,comps:['a']})
  assert.equal(rows.length,1)
  assert.equal(rows[0].personal,true)
  assert.equal(rows[0].id,home)
  assert.deepEqual(rows[0].ids,[home,away])
  assert.equal(planner.overlaps(rows).size,0)
 }
})
test('Two competitions with identical names and time cannot absorb an unknown live ID',()=>{
 const extra={...feed,events:{...feed.events,4567:[t,'16','17','c','',title,'/match/?game=4567']}}
 const stored={5887722:{title,kick},[away]:{title,kick}}
 assert.equal(Object.keys(compact(stored,groups(extra,stored,guide))).length,2)
})
