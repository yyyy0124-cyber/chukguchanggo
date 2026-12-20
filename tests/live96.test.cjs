const {test}=require('node:test')
const assert=require('node:assert/strict')
const vm=require('node:vm')
const fs=require('node:fs')
const src=fs.readFileSync(require.resolve('../pulse/live.js'),'utf8')
const date='2030-04-03T10:00:00Z'
const game=['2030-04-03T19:00','a','b',[],'test']
const goal={team:{id:'1'},clock:{displayValue:'5′'},athletesInvolved:[{displayName:'A'}],scoringPlay:true}
const red={...goal,redCard:true,scoringPlay:false}
function event(score,details){
 const competitors=[{homeAway:'home',id:'1',score},{homeAway:'away',id:'2',score:'0'}]
 return {id:'123',date,status:{type:{state:'in'},displayClock:'6′'},competitions:[{competitors,details}]}
}
function simulate(events=[]){
 let at=Date.parse(date)+360000
 const ctx={ccPulse:{games:{'7':game}},ccClubs30:{a:{name:'A',uid:'1'},b:{name:'B',uid:'2'}},
  document:{getElementById(){},createElement(){return {}},addEventListener(){},dispatchEvent(){}},
  addEventListener(){},setInterval(){},Event,AbortSignal,
  Date:class extends Date{static now(){return at}},
  localStorage:{getItem(){return '{"7":{"start":true}}'}},
  fetch:async url=>({ok:true,json:async()=>url.includes('/scoreboard')?{events}:{}})
 }
 ctx.window=ctx
 vm.runInNewContext(src,ctx)
 return {api:ctx.ccLive,advance:seconds=>{at+=seconds*1000}}
}
test('alternate provider drops duplicate or revoked events, including a late score reversal',()=>{
 const {api}=simulate()
 const log=score=>Array.from(api.parse(event(score,[goal,goal,red,red,
  {...goal,clock:{displayValue:'6′'},isOverturned:true}]),game).log,r=>r[1])
 assert.deepEqual(log(1),['득점','퇴장'])
 assert.deepEqual(log(0),['퇴장'])
 assert.equal(api.parse({...event(1,[goal]),date:'2030-04-03T10:01:00Z'},game),undefined)
})
test('ambiguous fixtures stay hidden and a stalled clock recovers only with a new sample',async()=>{
 const match=event(1,[goal]),events=[match,{...match,id:'124'}]
 const {api,advance}=simulate(events)
 await api.tick(true)
 assert.equal(api.active.size,0)
 events.pop()
 await api.tick(true)
 const current=()=>api.active.get('7')
 assert.equal(current().time,'6′')
 advance(120)
 await api.tick(true)
 assert.equal(current().stalled,true)
 match.status.displayClock='8′'
 await api.tick(true)
 assert.equal(current().time,'8′')
 assert.ok(!current().stalled)
})
