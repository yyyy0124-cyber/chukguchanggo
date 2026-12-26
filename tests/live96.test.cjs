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
function simulate(events=[],hooks={}){
 let at=Date.parse(date)+360000
 const ctx={ccPulse:{games:{'7':game}},ccClubs30:{a:{name:'A',uid:'1'},b:{name:'B',uid:'2'}},
  document:{getElementById(){},createElement(){return {}},addEventListener(){},dispatchEvent(e){hooks.dispatch?.(e)}},
  addEventListener(){},setInterval(){},Event,AbortSignal,
  Date:class extends Date{static now(){return at}},
  localStorage:{getItem(){return '{"7":{"start":true}}'}},
  fetch:async url=>({ok:true,json:async()=>url.includes('/scoreboard')?{events}:hooks.summary?.()||{}})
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

test('unknown scorers stay team-only until a matching named entry arrives',()=>{
 const {api}=simulate()
 const blank={...goal,athletesInvolved:[{displayName:'<TBD>'}]}
 const log=details=>api.parse(event(1,details),game).log
 for(const first of [blank,{...goal,athletesInvolved:[]}]){
  assert.equal(log([first])[0][2],'')
  assert.equal(log([first])[0][3],0)
  for(const list of [[first,goal],[goal,first]]){
   const rows=log(list)
   assert.equal(rows.length,1)
   assert.equal(rows[0][2],'A')
  }
 }
 assert.equal(log([{...blank,isGoalDisallowed:true}]).length,0)
})

test('publish goals before slow summaries and retry after reconnecting mid-request',async()=>{
 let release,calls=0
 const delayed=new Promise(resolve=>{release=resolve})
 const match=event(1,[goal]),scores=[]
 const {api}=simulate([match],{
  dispatch(e){if(e.type==='cc-live-tick')scores.push(api.active.get('7')?.score)},
  summary(){calls++;return calls===1?delayed:{}}
 })
 const pending=api.tick(true)
 await new Promise(resolve=>setImmediate(resolve))
 assert.deepEqual(scores,['1 – 0'])
 assert.equal(calls,1)
 match.competitions[0].competitors[0].score='0'
 api.tick(true)
 release({})
 await pending
 assert.equal(calls,2)
 assert.equal(scores.at(-1),'0 – 0')
 assert.equal(api.active.get('7').log.length,0)
})
