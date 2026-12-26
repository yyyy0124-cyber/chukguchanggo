const {test}=require('node:test')
const assert=require('node:assert/strict')
const {scene}=require('../insights/edition98.js')
const {report}=require('../features94.js')
const game={state:'post',complete:true,source:'FotMob',t:'2026-12-24T01:00',names:['홈','원정'],score:[3,2],
 events:[[29,1],[50,0],[59,0],[61,0],[69,1]].map(([m,s])=>[m,0,s,'득점'])}
const text=g=>report(g,Date.parse('2026-12-25T01:00+09:00')).lines.join(' ')
test('a turnaround is distinguished from the following goal in both summaries',()=>{
 assert.match(scene(game),/59분 역전골.*61분 추가골/)
 assert.match(text(game),/59분 홈 역전골/)
 assert.doesNotMatch(text({...game,kr:[[0,'1','선수','','','명단 제외']],stats:[[0,'1','A',8,90,0,0,0,1,1]]}),/90분|1골|평점/)
})
test('no inferred goal sequence for inconsistent times, scores or provisional feeds',()=>{
 for(const bad of [{score:[2,3]},{events:[[null,0,1,'득점'],...game.events.slice(1)]},{fastSource:true},{complete:false}]){
  assert.equal(scene({...game,...bad}),'')
  assert.doesNotMatch(text({...game,...bad}),/선제골|결승골|역전골/)
 }
})
