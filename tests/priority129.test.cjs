const {test}=require('node:test')
const assert=require('node:assert/strict')
const {phase,select}=require('../pulse/priority129.js')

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
