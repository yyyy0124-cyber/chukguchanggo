const {test}=require('node:test')
const assert=require('node:assert/strict')
const {phase,select,morning}=require('../pulse/priority129.js')

test('kickoff, freshness and final boundaries are independent of midnight',()=>{
 assert.equal(phase('pre',-91),'next')
 assert.equal(phase('pre',-90),'soon')
 assert.equal(phase('pre',0),'waiting')
 assert.equal(phase('in',40,true),'live')
 assert.equal(phase('in',40,false),'waiting')
 assert.equal(phase('post',125),'result')
 assert.equal(phase('post',360),'past')
 assert.equal(phase('post',-5),'past')
})
test('show active matches first, include the next fixture of each favorite across a long break',()=>{
 const g=(id,t,phase,favorite=false)=>({id,t,phase,favorite})
 const games=[
  g('quiet','2031-01-18T03:30','next',true),g('now','2030-12-31T23:55','live'),
  g('after','2031-01-01T17:30','next'),g('soon','2031-01-01T00:30','soon'),
  g('old','2030-12-31T05:00','past'),g('final','2030-12-31T21:00','result'),
  g('next','2031-01-01T02:30','next',true),g('next','2031-01-01T23:00','next',true),
  g('liveFavorite','2030-12-31T23:59','live',true)]
 assert.deepEqual(select(games,'2030-12-31','2031-01-01').map(g=>g.id),
  ['liveFavorite','now','soon','final','next','quiet','next','after'])
})

test('morning recap follows Seoul even across New Year',()=>{
 const kst=t=>Date.parse(t+':00+09:00')
 const start=kst('2030-12-31T18:00'),dawn=kst('2031-01-01T06:00'),noon=kst('2031-01-01T12:00')
 assert.equal(morning(start,dawn-1),false)
 assert.equal(morning(start-1,dawn),false)
 assert.equal(morning(start,dawn),true)
 assert.equal(morning(dawn-1,noon-1),true)
 assert.equal(morning(dawn,noon-1),false)
 assert.equal(morning(start,noon),false)
})
test('an approaching night fixture follows live games but precedes afternoon results',()=>{
 const game=(id,phase,t,extra={})=>({id,phase,t:'2031-01-01T'+t,...extra})
 const rows=[game('night','next','03:00',{tonight:true}),game('later','next','21:00',{favorite:true}),
  game('done','result','00:10'),game('running','live','00:30'),game('soon','soon','01:30')]
 assert.deepEqual(select(rows,'2030-12-31','2031-01-01').map(g=>g.id),['running','soon','night','done','later'])
 const gap=[game('a','next','13:30'),game('b','next','11:40'),game('a','next','16:30')]
 assert.deepEqual(select(gap,'2030-12-26','2030-12-27').map(g=>g.t),['2031-01-01T11:40','2031-01-01T13:30'])
})
test('morning keeps active games and recent results, never ranks hidden scores',()=>{
 const g=(name,phase,t,points=0,favorite=false)=>({name,phase,t,points,favorite,morning:phase==='result'&&t<'06',rating:'7.5'})
 const rows=[g('goal','result','01',1),g('fav','result','02',0,true),g('other','result','04'),
  g('live','live','07'),g('soon','soon','09'),g('early','result','06')]
 const names=hidden=>select(rows,'','',hidden).map(g=>g.name)
 assert.deepEqual(names(false),['live','soon','early','fav','goal','other'])
 assert.deepEqual(names(true),['live','soon','early','fav','other','goal'])
})
