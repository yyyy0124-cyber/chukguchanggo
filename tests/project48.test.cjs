const project=require('../pulse/project48.js')
const test=require('node:test'),assert=require('node:assert/strict')
const base=[['a',3,9,5],['b',3,7,2],['c',3,2,-3]]
const fixtures={k:['t','a','b',[],'4'],p:['t','a','b',[],'PO'],z:['t','a','b',[1,2],'4']}
const row={state:'in',t:'t',a:'a',b:'b',score:['0','2']}
test('projections apply pending results once without mutating the table',()=>{
 const result=project(base,fixtures,[['k',row],['k',row],['z',row],['p',row]])
 assert.equal(result.included.length,1)
 assert.deepEqual(result.rows.map(x=>[x.id,x.played,x.pts,x.gd]),[['b',4,10,4],['a',4,9,3],['c',3,2,-3]])
 assert.equal(base[0][1],3)
})
test('score correction, missing score, postponement and fixture mismatches',()=>{
 for(const patch of [{state:'pre'},{score:[]},{t:'t2'},{score:['','1']},{a:'c'}])assert.equal(project(base,fixtures,[['k',{...row,...patch}]]).included.length,0)
 assert.deepEqual(project(base,fixtures,[['k',{...row,score:[0,0]}]]).rows.map(x=>x.pts),[10,8,2])
})
