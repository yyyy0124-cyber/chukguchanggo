const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const vm=require('node:vm')
function setup(){
 const store=new Map(),timers=new Map()
 let now=Date.now()
 const document={hidden:false,addEventListener:(name,fn)=>document[name]=fn}
 const ctx={window:{},document,AbortSignal,Date:class extends Date{static now(){return now}},
  localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)},
  setTimeout:(f,ms)=>{timers.set(f,ms);return f},clearTimeout:f=>timers.delete(f)}
 vm.runInNewContext(fs.readFileSync('data55.js','utf8'),ctx)
 return {ctx,api:ctx.window.ccData55,advance:ms=>now+=ms,timers,document}
}
test('coalesce concurrent requests and release on failure',async()=>{
 const {api}=setup()
 let n=0
 const get=()=>api.once('desk',async()=>++n)
 assert.deepEqual(await Promise.all([get(),get()]),[1,1])
 await assert.rejects(api.once('desk',async()=>{throw Error('down')}))
 assert.equal(await get(),2)
})
test('reuse only a failed source, recheck filters and honor a successful empty feed',async()=>{
 const {api}=setup()
 const fail=()=>Promise.reject(Error('offline'))
 await api.collect('centre',[['축구','족구'],['기존']],()=>true)
 const r=await api.collect('centre',[fail(),['신규']],v=>v!=='족구')
 assert.deepEqual([...r.rows],['축구','신규'])
 assert.equal(r.state.restored,1)
 assert.match(api.message(r.state),/이전 자료/)
 await api.collect('centre',[[],[]],Boolean)
 assert.equal((await api.collect('centre',[fail(),fail()],Boolean)).rows.length,0)
})
test('expired feeds never surface even if storage is blocked',async()=>{
 const {api,ctx,advance}=setup()
 ctx.localStorage=null
 await api.collect('league',[['A']],Boolean)
 assert.equal(api.read('league.0').data[0],'A')
 advance(72*3600000)
 assert.equal(api.read('league.0'),null)
})
test('background tabs cancel polling and resume once when overdue',async()=>{
 const {document,api,timers,advance}=setup()
 let calls=0
 document.hidden=true
 api.pulse(()=>calls++,500)
 assert.equal(calls,0)
 document.hidden=false
 await document.visibilitychange()
 await document.visibilitychange()
 assert.equal(calls,1)
 assert.equal(timers.size,1)
 document.hidden=true
 await document.visibilitychange()
 assert.equal(timers.size,0)
 advance(501)
 document.hidden=false
 await document.visibilitychange()
 assert.equal(calls,2)
})
test('invalid roster preserves validated snapshot for at most 48 hours',async()=>{
 const {api,ctx,advance}=setup()
 const roster=JSON.parse(fs.readFileSync('players/overseas.json','utf8'))
 ctx.fetch=async()=>({ok:true,headers:new Headers(),json:async()=>roster})
 assert.equal((await api.roster()).cached,false)
 ctx.fetch=async()=>({ok:true,headers:new Headers(),json:async()=>({players:[]})})
 assert.equal((await api.roster()).cached,true)
 advance(48*3600000)
 await assert.rejects(api.roster())
})
