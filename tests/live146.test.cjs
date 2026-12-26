const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const vm=require('node:vm')

const start=Date.parse('2030-04-03T10:11:50Z')
const iso=ms=>new Date(ms).toISOString()
const one=['2030-04-03T19:00','12','34',[],'cup']
const two=['2030-04-03T19:00','45','67',[],'eng.1']
function row(id=123,at=start,score=[0,0],extra={}){
 const [t,a,b,,c]=id===123?one:two
 return {t,a,b,c,names:['Home','Away'],source:'FotMob',u:'/matches/test#'+id,state:'in',
  checked:iso(Math.floor(at/60000)*60000),collectedAt:iso(at),score,clock:'11′',
  complete:true,events:[],stats:[],out:[],kr:[],...extra}
}
const full=(rows={123:row()})=>({_meta:{form:{club:1},registrations:{88:{team:'45'}}},...rows})
const slot=(at,rows)=>({_meta:{live146:1,publishedAt:iso(at)},...rows})
const burst=url=>url.includes("/pulse/live148/")
const path=url=>url.includes('/pulse/live146/')
const noop=()=>{}
async function browser({games={123:one},feed=full(),batch=null,at=start}={}){
 const requests=[],storage=new Map(),paints=[]
 const state={now:at,feed,batch,requests,storage,paints}
 const box={window:{ccPulse:{games},addEventListener:noop},Date:class extends Date{static now(){return state.now}},
  document:{querySelectorAll:()=>[],getElementById:()=>null,addEventListener:noop,dispatchEvent:()=>{
   paints.push(box.window.ccLineups.records()[123]?.score.join('-'))
  }},
  sessionStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},
  Event,AbortSignal,setInterval:noop,fetch:async(url,opt)=>{
   requests.push(url)
   const data=burst(url)?state.next:path(url)?(url.includes('/main/')?state.backup:state.batch):state.feed
   if(data instanceof Error)throw data
   if(opt.credentials!=='omit'||opt.referrerPolicy!=='no-referrer')return {ok:false}
   return {ok:!!data,headers:{has:()=>!!data?.saved},json:async()=>data}
  }}
 let timer
 box.window.setTimeout=(fn,ms)=>{timer={fn,at:state.now+ms};return 1}
 box.window.clearTimeout=()=>{timer=null}
 state.nextTimer=()=>timer?.at
 state.wake=async()=>{
  const t=timer
  timer=null
  assert.ok(t)
  state.now=t.at
  await t.fn()
 }
 state.document=box.document
 for(const file of ['health56','lineups'])vm.runInNewContext(fs.readFileSync('pulse/'+file+'.js','utf8'),box)
 const api=box.window.ccLineups
 await api.ready
 state.read=()=>api.records()
 state.advance=async(ms=10000,force=false)=>{
  requests.length=0
  state.now+=ms
  await api.tick(force)
 }
 return state
}

test('live slots wrap at 12 minutes and preserve the base, XI and a later revoked goal',async()=>{
 const side=['4-4-2',Array.from({length:11},(_,i)=>[String(i+1),'A'+i])]
 const before=row(123,start-75000,[0,0],{l:[side,side],at:iso(start-75000)})
 const b=await browser({feed:full({123:before}),batch:slot(start,{123:row(123,start,[1,0])})})
 assert.match(b.requests.find(path),/\/71\.json$/)
 assert.equal(b.read()[123].score.join('-'),'1-0')
 assert.equal(b.read()[123].l[0][1].length,11)
 assert.equal(b.read()._meta.form.club,1)
 assert.equal(b.read()._meta.live146,undefined)
 const next=start+10000
 b.batch=slot(next,{123:row(123,next,[0,0])})
 await b.advance()
 assert.equal(b.requests.length,1)
 assert.match(b.requests[0],/\/00\.json$/)
 assert.equal(b.read()[123].score.join('-'),'0-0')
 assert.equal(JSON.parse(b.storage.get('cc.day40')).data[123].collectedAt,iso(next))
 b.batch=slot(next,{123:row(123,start,[1,0])})
 await b.advance(10000,true)
 assert.equal(b.read()[123].score.join('-'),'0-0')
 assert.deepEqual([...new Set(b.paints)],['1-0','0-0'])
})

test('missing one game falls back in the same poll without overwriting the other',async()=>{
 const b=await browser({games:{123:one,456:two},feed:full({123:row(),456:row(456)})})
 const at=start+10000
 b.batch=slot(at,{123:row(123,at,[1,0]),456:row(456,at,[9,9],{b:'other'})})
 b.feed=full({123:row(),456:row(456,at,[0,1])})
 await b.advance()
 assert.ok(path(b.requests[0]))
 assert.ok(b.requests[1].includes('/main/pulse/live146/'))
 assert.ok(b.requests[2].includes('lineups.json'))
 assert.equal(b.read()[123].score.join('-'),'1-0')
 assert.equal(b.read()[456].score.join('-'),'0-1')
})

test('reject expired, future, unverified, cached and broken responses, recover immediately',async()=>{
 const b=await browser()
 const bad=[
  at=>slot(at-90000,{123:row(123,at-90000,[9,9])}),
  at=>slot(at+10000,{123:row(123,at,[9,9])}),
  at=>({...slot(at,{123:row(123,at,[9,9])}),saved:true}),
  at=>slot(at,{123:row(123,at,[9,9],{u:'/matches/other#234'})}),
  at=>slot(at,{123:row(123,at,[9,9],{t:'2030-04-03T18:59'})}),
  at=>slot(at,{123:row(123,at,[9,9],{source:'other'})}),
  at=>slot(at,{123:row(123,at,[9,9],{collectedAt:'bad'})}),
  at=>slot(at,{123:row(123,at+90000,[9,9])}),
  at=>slot(at,{123:row(123,at,[9,9],{stats:{}})}),
  at=>slot(at,{123:row(123,at,[9,9],{t:{toString:null}})}),
  at=>full({123:row(123,at,[9,9])}),
  ()=>null,()=>new Error('timeout')
 ]
 for(const make of bad){
  const at=b.now+10000
  b.batch=make(at)
  b.feed=full({123:row(123,at,[1,1])})
  await b.advance()
  assert.ok(b.requests[0].includes('/live-scores-147/')&&b.requests[1].includes('/main/pulse/live146/'))
  assert.ok(b.requests[2].includes('/pulse/lineups.json?'))
  assert.equal(b.read()[123].collectedAt,iso(at))
  assert.equal(b.read()[123].score.join('-'),'1-1')
 }
})

test('a full-feed outage still shows the verified score before Pages, without caching a fake base',async()=>{
 const b=await browser({feed:null,batch:slot(start,{123:row(123,start,[1,0]),456:row(456)})})
 assert.equal(b.read()[123].score.join('-'),'1-0')
 assert.equal(b.read()[456],undefined)
 assert.equal(b.storage.size,0)
 b.feed=full()
 b.batch=slot(start+10000,{123:row(123,start+10000,[1,1])})
 await b.advance()
 assert.equal(b.read()._meta.form.club,1)
 assert.equal(b.read()[123].score.join('-'),'1-1')
 b.feed=null
 b.batch=slot(start+20000,{123:row(123,start+20000,[1,2])})
 await b.advance(10000,true)
 assert.equal(b.read()[123].score.join('-'),'1-2')
 assert.equal(b.read()._meta.form.club,1)
})

test('recover an unscheduled overseas game only on the registered side',async()=>{
 const kr=[[0,'88','선수','구단','player','선발']]
 const b=await browser({batch:slot(start,{123:row(),456:row(456,start,[1,1],{kr}),
  789:row(789,start,[3,1],{kr:[[1,...kr[0].slice(1)]]})})})
 assert.equal(b.read()[456].score.join('-'),'1-1')
 assert.equal(b.read()[789],undefined)
})

test('skip extra paths outside the live window, refresh the base and retain a final score',async()=>{
 const idle=await browser({at:start-4*3600000,feed:full({123:row(123,start-4*3600000,[],{state:'pre'})})})
 assert.equal(idle.requests.some(path),false)
 const b=await browser()
 const finish=start+300000
 b.batch=slot(finish,{123:row(123,finish,[2,1],{state:'post',clock:'',finishedAt:iso(finish)})})
 await b.advance(300000)
 assert.equal(b.requests.filter(path).length,1)
 assert.ok(b.requests.some(u=>u.includes('/lineups.json?')))
 assert.equal(b.read()[123].state,'post')
 await b.advance(10000)
 assert.equal(b.requests.length,0)
 await b.advance(300000,true)
 assert.equal(b.read()[123].score.join('-'),'2-1')
 assert.equal(b.read()[123].state,'post')
})

test('Data-only branch handles consecutive samples in one minute, main slots cover downtime',async()=>{
 const b=await browser()
 const at=start+30000
 b.batch=slot(at,{123:row(123,at,[0,0])})
 await b.advance(30000)
 assert.equal(b.requests.length,1)
 assert.match(b.requests[0],/\/live-scores-147\/pulse\/live146\//)
 assert.equal(b.read()[123].collectedAt,iso(at))
 b.batch=slot(at+30000,{123:row(123,at+30000,[1,0])})
 await b.advance(30000)
 assert.equal(b.read()[123].score.join('-'),'1-0')
 b.batch=new Error('branch offline')
 b.backup=slot(at+40000,{123:row(123,at+40000,[0,0])})
 await b.advance(10000)
 assert.equal(b.requests.length,2)
 assert.match(b.requests[1],/\/main\/pulse\/live146\//)
 assert.equal(b.read()[123].score.join('-'),'0-0')
 b.batch=slot(at+30000,{123:row(123,at+30000,[1,0])})
 await b.advance()
 assert.equal(b.read()[123].score.join('-'),'0-0')
})
test('before kickoff, rotation stays on the established main branch',async()=>{
 const at=start-14*60000
 const b=await browser({at,feed:full({123:row(123,at,[],{state:'pre'})})})
 assert.ok(b.requests.some(url=>url.includes('/main/pulse/live146/')))
 assert.ok(!b.requests.some(url=>url.includes('live-scores-147')))
})

test('check around the 10s sample only, stop immediately on success and keep the regular timer independent',async()=>{
 const b=await browser()
 assert.equal(b.nextTimer(),start+10400)
 b.next=slot(start,{123:row()})
 await b.wake()
 b.next=slot(start+11000,{123:row(123,start+10000,[1,0])})
 await b.wake()
 const calls=b.requests.filter(burst)
 assert.equal(calls.length,2)
 assert.equal(calls[0].endsWith('/live148/'+String((start/1000+10)%600).padStart(3,'0')+'.json'),true)
 assert.notEqual(calls[0],calls[1])
 assert.equal(b.read()[123].score.join('-'),'1-0')
 assert.equal(b.nextTimer(),start+20400)
 assert.equal(b.read()._meta.form.club,1)
 await b.advance(9000)
 assert.equal(b.read()[123].score.join('-'),'1-0')
 assert.ok(b.requests.some(path))
 b.next=slot(start+20000,{123:row(123,start+20000,[0,0])})
 await b.wake()
 assert.equal(b.read()[123].score.join('-'),'0-0')
 for(const offset of [30000,40000,50000,60000]){
  assert.equal(b.nextTimer(),start+offset+400)
  b.next=slot(start+offset,{123:row(123,start+offset,[0,0])})
  await b.wake()
  assert.equal(b.read()[123].collectedAt,iso(start+offset))
 }
 assert.equal(b.nextTimer(),start+70400)
})
test('a fractional collection time never starts the next probe early',async()=>{
 const feed=full({123:{...row(),collectedAt:new Date(start-140).toISOString()}})
 const b=await browser({feed})
 assert.equal(b.nextTimer(),start+9860)
})
test('a split publication keeps probing for the later game without rolling back the first',async()=>{
 const b=await browser({games:{123:one,456:two},feed:full({123:row(),456:row(456)})})
 const first=row(123,start+10000,[1,0])
 b.next=slot(start+10000,{123:first,456:row(456)})
 await b.wake()
 assert.equal(b.read()[123].score.join('-'),'1-0')
 assert.equal(b.read()[456].collectedAt,iso(start))
 assert.equal(b.nextTimer(),start+11400)
 await b.wake()
 assert.equal(b.nextTimer(),start+12400)
 b.next=slot(start+12000,{123:row(),456:row(456,start+12000,[0,1])})
 await b.wake()
 assert.equal(b.read()[123].score.join('-'),'1-0')
 assert.equal(b.read()[456].score.join('-'),'0-1')
 assert.equal(b.nextTimer(),start+20400)
 assert.equal(new Set(b.requests.filter(burst)).size,3)
})
test('keep checking for the last of three response groups',async()=>{
 const b=await browser({games:{123:one,456:two},feed:full({123:row(),456:row(456)})})
 b.next=slot(start+10000,{123:row(123,start+10000,[1,0])})
 for(let i=10;i<19;i++)await b.wake()
 b.next=slot(start+19000,{456:row(456,start+18000,[0,1])})
 await b.wake()
 assert.equal(b.read()[456].score.join('-'),'0-1')
 assert.equal(b.nextTimer(),start+20400)
})
test('an expired game yields to the next live window even without another regular poll',async()=>{
 const b=await browser({games:{123:one,456:two},feed:full({123:row(),456:row(456)})})
 b.next=slot(start+10000,{123:row(123,start+10000,[1,0])})
 for(let i=10;i<20;i++){
  assert.equal(b.nextTimer(),start+i*1000+400)
  await b.wake()
 }
 assert.equal(b.requests.filter(burst).length,10)
 assert.equal(b.nextTimer(),start+20400)
 b.next=slot(start+20000,{123:row(123,start+20000,[2,0])})
 await b.wake()
 assert.equal(b.read()[123].score.join('-'),'2-0')
 assert.equal(b.nextTimer(),start+30400)
})
test('extra lookups reject mismatched games, expire, and never wake while hidden or at half-time',async()=>{
 const b=await browser()
 b.next=slot(start+10000,{123:row(123,start+10000,[5,5],{b:'other'})})
 await b.wake()
 b.next=slot(start-35000,{123:row(123,start+10000,[8,0])})
 await b.wake()
 b.next=null
 for(let i=0;i<8;i++)await b.wake()
 assert.equal(b.nextTimer(),undefined)
 assert.equal(b.requests.filter(burst).length,10)
 assert.equal(b.read()[123].score.join('-'),'0-0')
 const hidden=await browser()
 hidden.document.hidden=true
 await hidden.wake()
 assert.equal(hidden.requests.filter(burst).length,0)
 for(const fields of [{clock:'HT'},{clockDelayed:true},{lastAttempt:iso(start)}]){
  const paused=await browser({feed:full({123:row(123,start,[1,0],fields)})})
  assert.equal(paused.nextTimer(),undefined)
 }
})
test('a visible kickoff uses one shared two-second path until the first verified live update',async()=>{
 const kickoff=Date.parse(one[0]+':00+09:00'),at=kickoff-2400
 const pre=row(123,at,[],{state:'pre',clock:'',collectedAt:null})
 const b=await browser({at,feed:full({123:pre})})
 assert.equal(b.nextTimer(),kickoff+400)
 b.next=slot(kickoff,{123:row(123,kickoff,[2,0],{b:'other'})})
 await b.wake()
 assert.equal(b.read()[123].state,'pre')
 assert.equal(b.nextTimer(),kickoff+2400)
 b.next=slot(kickoff+2000,{123:row(123,kickoff+1200,[0,0])})
 await b.wake()
 assert.equal(b.read()[123].state,'in')
 assert.equal(b.requests.filter(burst).length,2)
 assert.equal(b.nextTimer(),kickoff+11400)
 const idle=await browser({at:kickoff+600000,feed:full({123:pre})})
 assert.equal(idle.nextTimer(),undefined)
 const hidden=await browser({at,feed:full({123:pre})})
 hidden.document.hidden=true
 await hidden.wake()
 assert.equal(hidden.requests.filter(burst).length,0)
})
