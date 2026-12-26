const {test}=require('node:test')
const assert=require('node:assert/strict')
const tv=require('../pulse/broadcast.js')
const t='2026-12-26T21:30',pair='A vs B',checked='2026-12-26T20:33'
const data={events:{id:[t,'a','b','cup','',pair,'/live/']},players:{},leagues:{}}
const review={t,title:pair,checked,window:1,status:'not_found',providers:['tvn','spotv']}
const official=[t,'official','spotv','https://www.spotvnow.co.kr/football/schedule',checked,pair,'paid']
const now=tv.kick(checked)
const guide=(row,check=review)=>tv.compile(data,{matches:{id:row},reviews:{id:check}},[])
const count=(g,type)=>tv.select(data,g,{view:'today',type},now).length
test('no result, unavailable and explicit no broadcast remain separate',()=>{
 const base=guide(null).get('id')
 assert.equal(base.type,'unknown')
 assert.match(tv.description(base),/확인 중/)
 assert.deepEqual(base.review.providers,['tvn','spotv'])
 assert.equal(count(guide(null),'unlisted'),0)
 for(const patch of [{title:'B vs A'},{t:checked},{window:2},{checked:'xx'}])assert.equal(guide(null,{...review,...patch}).get('id').review,undefined)
 assert.equal(guide(null,{...review,status:'unavailable',providers:[]}).get('id').review.status,'unavailable')
 const none=[...official.slice(0,6)];none[1]='unlisted'
 assert.equal(count(guide(none),'unlisted'),1)
 assert.equal(count(guide(none),'unknown'),0)
 assert.equal(tv.description(guide(none).get('id')),'SPOTV NOW 미편성')
 assert.equal(guide(none).get('id').target,undefined)
 none[3]='https://www.spotvnow.co.kr.example/x'
 assert.equal(count(guide(none),'unlisted'),0)
})
test('watching links stay on a verified service and access filters require explicit fees',()=>{
 const info=guide(official).get('id')
 assert.equal(count(guide(official),'paid'),1)
 assert.equal(count(guide(official.slice(0,6)),'paid'),0)
 assert.equal(info.direct,undefined)
 assert.equal(info.target,official[3])
 assert.doesNotMatch(tv.description(info),/재확인|확인 대기/)
 const direct=[...official];direct[3]='https://www.spotvnow.co.kr/live/abcd'
 assert.equal(guide(direct).get('id').target,direct[3])
 direct[3]='https://example.com/live/abcd'
 assert.equal(guide(direct).get('id').target,undefined)
})
test('local alerts cover confirmation, corrected access and withdrawal only once',()=>{
 const active={id:{pair,t,value:tv.observed(guide(null).get('id'))}}
 const poll=row=>tv.changesFor(data,guide(row),active,now)
 assert.equal(poll(official).length,1)
 assert.equal(poll(official).length,0)
 assert.equal(poll(null).length,0)
 assert.equal(poll(official).length,0)
 const free=[...official];free[6]='free'
 assert.equal(poll(free)[0].info.access,'free')
 const withdrawal=[...official.slice(0,6)];withdrawal[1]='withdrawn'
 assert.equal(poll(withdrawal)[0].info.withdrawn,true)
 active.id.pair='B vs A'
 assert.equal(poll(official).length,0)
 tv.changesFor(data,new Map(),active,now+86400000)
 assert.deepEqual(active,{})
})

test('newer platform check only supersedes an estimate on the checked platform',()=>{
 const estimate=[t,'guide','spotv','https://my-team-calendar.com/fixture','2026-12-26T14:00',pair]
 assert.equal(guide(estimate).get('id').type,'unknown')
 estimate[2]='coupang'
 assert.equal(guide(estimate).get('id').type,'guide')
 estimate[2]='spotv';estimate[4]='2026-12-26T21:15'
 assert.equal(guide(estimate).get('id').type,'guide')
 assert.equal(guide(official).get('id').type,'official')
})

test('do not let pending duplicate calendar entries hide the active listing',()=>{
 const fixture=[t,'a','','cup','',pair]
 const pending=[...fixture];pending[4]='pending'
 const book={events:{k:fixture,other:pending},players:{slug:'a'}}
 assert.equal(tv.resolve(book,'123',t,pair),'k')
 assert.equal(tv.resolve(book,'123',t,null,'slug'),'k')
 pending[5]='A vs C'
 assert.equal(tv.resolve(book,'123',t,null,'slug'),undefined)
 pending[5]=pair;pending[4]=''
 assert.equal(tv.resolve(book,'123',t,pair),undefined)
})
