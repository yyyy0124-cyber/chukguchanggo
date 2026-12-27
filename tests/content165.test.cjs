'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const {catalog,articles,related,fixture}=require('../insights/videos103.js')
const channel='UCrnWcWwlBUSvYra46zPqK_w'
const pair='VRwJH7BlCk0',kim='kim-min-su',eom='eom-ji-sung'
const a={id:'5837029',time:'2026-12-27T00:00',route:'archive'}
const b={id:'5794016',time:'2026-12-27T02:45',route:'archive'}
const clip={id:pair,title:'엄지성 경기만 보고 자려 했는데 김민수가 또 넣었다!'}
const meta={players:{[kim]:'김민수',[eom]:'엄지성'},clubs:{},news157:[
 [eom,a.id,a.time,'스완지 시티','울버햄프턴','2–2','swansea-city',true,0,1],
 [kim,b.id,b.time,'레인저스','킬마녹','4–1','rangers',true,1,0]
],articles:[
 ['/news/other/','엄지성의 다른 경기',[],'2026-12-28','12345',[eom],'2026-12-28T00:00','review'],
 ['/news/before/','엄지성 프리뷰',[],'2026-12-26',a.id,[eom],a.time,'preview'],
 ['/news/after/','엄지성 리뷰',[],'2026-12-27',a.id,[eom],a.time,'review'],
 ['/news/kim/','김민수 프리뷰',[],'2026-12-26',b.id,[kim],b.time,'preview']
]}
function library(games){
 return catalog({channel,shorts:[clip],links140:{[pair]:{games}}},meta)
}
test('one wrap-up links each fixture once and leaves room for each game in the two article slots',()=>{
 const [v]=library([a,b,a])
 assert.deepEqual(v.games,[a,b])
 assert.equal(v.match,undefined)
 assert.deepEqual(v.articles.slice(0,2).map(x=>x.url),['/news/after/','/news/kim/'])
 assert.equal(catalog.search([v],'엄지성 골').length,0)
 assert.equal(catalog.search([v],'김민수 골').length,1)
 for(const game of [a,b]){
  const context=fixture(meta,game.id,[game.time,'양 팀'],{})
  assert.equal(related([v],context).length,1)
  assert.equal(related([v],{...context,time:'2026-12-27T03:00'}).length,0)
  for(const x of articles(meta).filter(x=>x.match===game.id))assert.equal(related([v],x).length,1)
 }
})
test('malformed ids and conflicting kickoffs do not create misleading links',()=>{
 const [v]=library([a,b,{...a,time:b.time},null,{...b,id:'../x'},{id:'4',time:'12:00'}])
 assert.deepEqual(v.games,[b])
 assert.equal(v.match,b.id)
 assert.equal(v.articles[0].url,'/news/kim/')
})
test('a player in a wrap-up only matches teams from their own game',()=>{
 const clubs={'swansea-city':['스완지 시티','스완지'],rangers:['레인저스','레인저스']}
 const v=catalog({channel,shorts:[clip],links140:{[pair]:{games:[a,b],clubs:Object.keys(clubs)}}},{...meta,clubs})
 assert.equal(catalog.search(v,'김민수 레인저스').length,1)
 assert.equal(catalog.search(v,'엄지성 스완지').length,1)
 assert.equal(catalog.search(v,'레인저스 엄지성').length,0)
 assert.equal(catalog.search(v,'스완지 김민수').length,0)
 assert.equal(catalog.search(v,'엄지성 김민수').length,1)
})
test('exact fixture articles precede incidental player stories even if the clip has the same headline',()=>{
 const row=meta.articles[2]
 const [v]=catalog({channel,shorts:[{...clip,title:row[1]}],links140:{[pair]:{game:a}}},meta)
 assert.equal(v.articles[1].url,row[0])
 assert.equal(v.articles.at(-1).url,'/news/other/')
})
