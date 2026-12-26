const {test}=require('node:test')
const assert=require('node:assert/strict')
const a=require('../pulse/alerts93.js')
const server=require('../_push/server.cjs')
const p={kinds:a.kinds,lead:30,quiet:false}
const now=Date.parse('2026-12-21T02:00:00+09:00')
const game=()=>({names:['강원','서울'],t:'2026-12-21T02:00'})
const row=()=>({...game(),state:'in',source:'FotMob',u:'/matches/demo#123',l:true,checked:new Date(now).toISOString(),events:[[1,0,0,'득점','홍길동','김민재']],kr:[[0,'12','김민재','강원','kim-min-jae','선발']]})
test('KST quiet hours swallow notifications; kickoff uses the selected lead once',()=>{
 for(const lead of [10,30,60]){
  const g=game(),t=now-lead*60000
  assert.deepEqual(a.step(g,null,{...p,lead},t-1),[])
  assert.equal(a.step(g,null,{...p,lead},t).length,1)
  assert.equal(a.step(g,null,{...p,lead},t+1).length,0)
 }
 const g=game()
 assert.deepEqual(a.step(g,row(),{...p,quiet:true},now),[])
 assert.deepEqual(a.step(g,row(),p,now),[])
 assert.equal(a.quiet({quiet:true},now+5*3600000),false)
})
test('lineup, substitution, goal, assist, final and late rating are independent transitions',()=>{
 const g=game(),r=row()
 assert.deepEqual(a.step(g,r,p,now).map(e=>e.kind),['lineup','player','goal','assist'])
 assert.deepEqual(a.step(g,r,p,now),[])
 r.kr.push([1,'11','테스트','서울','test','교체 출전'])
 assert.equal(a.step(g,r,p,now)[0].kind,'player')
 r.state='post';r.score=[1,0]
 assert.equal(a.step(g,r,p,now)[0].kind,'final')
 r.stats=[[0,'12','김민재',7.9]]
 assert.equal(a.step(g,r,p,now)[0].kind,'rating')
 assert.deepEqual(a.step(g,r,p,now),[])
 assert.deepEqual(a.step(game(),r,p,now,true),[])
 assert.deepEqual(a.step(game(),r,p,now+3600000),[])
})
test('assist enrichment, corrected scorer, disallowed goal and reinstatement do not repeat the original alert',()=>{
 const g=game(),r={...row(),score:[1,0],complete:true,events:[[1,0,0,'득점','A','']]}
 const step=()=>a.step(g,r,p,now).filter(e=>['goal','assist'].includes(e.kind))
 assert.equal(step().length,1)
 r.events[0][5]='B'
 assert.deepEqual(step().map(x=>x.kind),['assist'])
 assert.deepEqual(step(),[])
 r.events[0]=[1,0,0,'득점','C','']
 assert.match(step()[0].message,/정정/)
 r.events=[];r.complete=false
 assert.deepEqual(step(),[])
 r.score=[0,0];r.complete=true;r.fastSource=true
 assert.deepEqual(step(),[])
 r.verifiedEvents=true
 assert.match(step()[0].message,/취소/)
 assert.deepEqual(step(),[])
 r.events=[[1,0,0,'득점','C','']];r.score=[1,0]
 assert.equal(step().length,1)
 assert.deepEqual(step(),[])
})
test('only authorized push providers are accepted and the simulated dispatcher redacts spoilers',async()=>{
 const input={prefs:p,mask:true,games:{123:{...game(),seen:[]}},subscription:{endpoint:'https://fcm.googleapis.com/fcm/send/sample',keys:{auth:'x'.repeat(22),p256dh:'x'.repeat(87)}}}
 const device=server.validate({...input,games:{}})
 assert.throws(()=>server.validate({...input,subscription:{...input.subscription,endpoint:'https://example.org/no'}}))
 device.games=input.games
 const sent=[]
 let record={id:'demo',data:JSON.stringify(device),rev:1}
 const store={list:()=>[record],update:(id,d)=>{record.data=JSON.stringify(d)},erase:()=>{record=null}}
 await server.dispatch(store,async(s,msg)=>sent.push(JSON.parse(msg)),{123:row()},now)
 assert.equal(sent.length,1)
 assert.equal(sent[0].body,'새 경기 소식이 있어요.')
 await server.dispatch(store,async()=>assert.fail(),{123:row()},now)
 const final={...row(),state:'post',score:[2,0]}
 await server.dispatch(store,async()=>{throw {statusCode:410}},{123:final},now)
 assert.equal(record,null)
})

test('a late name, retimed goal and identical assist are silent, VAR blocks a stale replay',()=>{
 const g=game(),r={...row(),score:[1,0],complete:true,events:[[1,0,0,'득점','<TBD>','TBA']]}
 const step=seconds=>{
  r.collectedAt=new Date(now+seconds*1000).toISOString()
  return a.step(g,r,p,now+50000).filter(e=>['goal','assist'].includes(e.kind)).map(e=>e.message)
 }
 assert.deepEqual(step(10),['1분 강원 득점'])
 r.events=[[1,0,0,'득점','A','B']]
 assert.deepEqual(step(14),['1분 B 도움'])
 r.events=[[2,0,0,'득점','A','B']]
 assert.deepEqual(step(18),[])
 r.events=[[2,0,0,'득점','C','B']]
 assert.deepEqual(step(21),['2분 C 득점 기록 정정'])
 r.events=[[2,0,0,'득점','C','D']]
 assert.deepEqual(step(22),['2분 D 도움 기록 정정'])
 r.events=[];r.score=[0,0]
 assert.deepEqual(step(30),['강원 득점 취소 · 0 – 0'])
 assert.deepEqual(step(32),[])
 r.events=[[2,0,0,'득점','C','D']];r.score=[1,0]
 assert.deepEqual(step(29),[])
 assert.deepEqual(step(40),['2분 C 득점','2분 D 도움'])
 assert.deepEqual(step(45),[])
})

test('a fresh scoreboard does not reissue old primary events or delayed player stats',()=>{
 const g=game(),r={...row(),score:[1,0],complete:true,fastSource:true,verifiedEvents:true,
  eventChecked:new Date(now-20*60000).toISOString()}
 assert.deepEqual(a.step(g,r,p,now),[])
 const o={games:{},players:['kim-min-jae'],playerSince:now-60000,prefs:p}
 const stats=(seconds,n)=>a.playerAlerts(o,[['123',{...r,fastSource:false,collectedAt:new Date(now+seconds*1000).toISOString(),
  stats:[[0,'12','김민재',null,0,0,0,0,n,0]]}]],now+50000)
 assert.match(stats(10,1)[0].lines.join(),/김민재 득점/)
 assert.match(stats(30,0)[0].lines.join(),/기록 정정/)
 assert.deepEqual(stats(20,1),[])
 assert.deepEqual(stats(40,0),[])
})
