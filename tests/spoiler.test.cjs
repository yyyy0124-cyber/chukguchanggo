const {test}=require('node:test')
const assert=require('node:assert/strict')
const {prefs,outcome,expires}=require('../spoiler.js')
test('Spoiler mode is opt-in and invalid values do not change the duration',()=>{
 assert.deepEqual(prefs(null),{on:false,hours:0,mine:false})
 assert.deepEqual(prefs({on:'yes',hours:7}),prefs(null))
 assert.deepEqual(prefs({on:true,mine:true,hours:12}),{on:true,mine:true,hours:12})
})
test('Korean results, shootouts, and goal headlines exclude dates, kickoff times and formations',()=>{
 for(const s of ['첼시 2–1 승리','유럽파 2골','무승부','오현규 멀티골','원정 0:0','승부차기','2대1','4-0 완승'])assert.ok(outcome(s),s)
 for(const s of ['2026-12-16 중계 일정','토트넘 05:00 킥오프','선발 발표 4-3-3','손흥민 이적 소식','한국 축구대표팀 소집'])assert.equal(outcome(s),false,s)
})
test('Expiry uses first confirmed finish, with a KST fallback for historic fixtures',()=>{
 const kick='2026-12-16T23:00',end='2026-12-17T01:42+09:00'
 for(const h of [6,12,24]){
  assert.equal(expires(kick,end,'post',h),Date.parse(end)+h*3600000)
  assert.equal(expires(kick,null,'post',h),Date.parse('2026-12-17T01:00+09:00')+h*3600000)
  assert.equal(expires(kick,end,'in',h),Infinity)
 }
 assert.equal(expires(kick,end,'post',0),Infinity)
 assert.equal(expires('2026-12-16',null,'post',6),Date.parse('2026-12-17T05:59:59+09:00'))
})
