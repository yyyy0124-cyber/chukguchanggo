const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const vm=require('node:vm')
const box={window:{}}
vm.runInNewContext(fs.readFileSync('pulse/health56.js','utf8'),box)
const {inspect,report}=box.window.ccMatchHealth
const now=Date.parse('2026-12-16T19:00:00+09:00')
const offset=mins=>new Date(now+mins*60000).toISOString()
const t='2026-12-16T19:00'
const game=(age=0,state='in')=>({t,state,checked:offset(-age),score:[]})
const meta={form:{},discovered:offset(-300),retry:{},extra:{}}
const q={at:offset(-330),flags:[],matches:1}
test('idle for five hours is normal, but an old audit or old discovery still raises a warning',()=>{
 const m={1:{...game(350,'pre'),t:'2026-12-17T05:00'},_meta:meta}
 const s=report(q,m,{},now)
 assert.equal(s.reasons.length,0)
 assert.equal(s.active.length,0)
 assert.equal(s.next,now+600*60000)
 assert.ok(report({...q,at:offset(-481)},m,{},now).reasons.length)
 assert.ok(report(q,{...m,_meta:{...meta,discovered:offset(-481)}},{},now).reasons.length)
})
test('each match uses its own check time, independent of report and freshest fixture',()=>{
 const m={1:game(21),2:game(1),_meta:meta}
 const s=report({...q,at:offset(0),matches:2},m,{},now)
 assert.equal(s.oldest,Date.parse(offset(-21)))
 assert.equal(s.late.join(','),'1')
 assert.ok(s.reasons.length)
 assert.equal(inspect({1:game(14)},[],now).problem,false)
 assert.equal(inspect({1:game(15)},[],now).problem,true)
})
test('KST kickoff window includes two hours before kickoff and five hours after',()=>{
 const fixtures=[['1',[t,0,0,'']]]
 for(const n of [-120,0,300])assert.equal(inspect({},fixtures,now+n*60000).missing.length,1)
 for(const n of [-121,301])assert.equal(inspect({},fixtures,now+n*60000).missing.length,0)
 assert.equal(inspect({1:game(600,'post')},fixtures,now).problem,false)
 assert.equal(inspect({},[['1',[t,0,0,'1-1']]],now).problem,false)
})
test('missing, malformed, future, late start and unclosed live records cannot look healthy',()=>{
 for(const v of [undefined,'bad',offset(2)])assert.ok(inspect({1:{...game(),checked:v}},[],now).problem)
 assert.ok(inspect({1:game(0,'pre')},[],now+21*60000).overdue.length)
 assert.ok(inspect({1:game()},[],now+301*60000).overdue.length)
 assert.ok(inspect({1:{...game(),t:'bad'}},[],now).invalid.length)
})
test('extra competitions, mismatched kickoff and audit flags are not lost',()=>{
 const feed={1:game(),_meta:{...meta,extra:{2:[t,0,0,'cup','',[]]}}}
 assert.equal(inspect(feed,[],now).missing.join(','),'2')
 assert.ok(report(q,{1:game(),_meta:meta},{a:{games:[['2026-12-16T19:15',1,2,'',1]]}},now).missing.length)
 assert.ok(report({...q,flags:[['점수','1']]},{1:game(),_meta:meta},{},now).reasons.length)
})
test('early cup matches set the next kickoff and enter the watch list two hours before kickoff',()=>{
 const watch=Date.parse('2026-12-19T00:00:00+09:00')
 const feed={1:{...game(0,'pre'),t:'2026-12-19T02:30'},_meta:meta}
 const book={'133':{games:['2','3','4','5'].map(id=>['2026-12-19T02:00','a','b','',id]),interruptions:{5:true}}}
 assert.equal(report(q,feed,book,watch-1).missing.length,0)
 const state=report(q,feed,book,watch)
 assert.equal(state.next,watch+120*60000)
 assert.equal(state.missing.join(','),'2,3,4')
})
