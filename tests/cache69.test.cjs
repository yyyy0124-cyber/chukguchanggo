const test=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path')
test('Shared assets revalidate, retire earlier URLs and survive offline navigation',async()=>{
 const origin='https://chukguchanggo.com',handlers={},items=new Map(),requests=[]
 let offline=false
 const url=req=>new URL(req.url||req,origin)
 const find=(req,opts)=>[...items.keys()].filter(k=>opts?.ignoreSearch?url(k).pathname===url(req).pathname:k===url(req).href)
 const cache={
  put:async(k,v)=>items.set(url(k).href,v),
  keys:async(k,opts)=>(k?find(k,opts):[...items.keys()]).map(url=>({url})),
  delete:async k=>items.delete(url(k).href)
 }
 const context={URL,Headers,Response,location:{origin},self:{addEventListener:(type,fn)=>handlers[type]=fn},
  caches:{open:async()=>cache,match:async(k,opts)=>items.get(find(k,opts)[0])?.clone()},
  fetch:async(req,opts)=>{
   requests.push(opts?.cache)
   if(offline)throw Error('offline')
   return new Response(req.url,{headers:{Date:new Date().toUTCString()}})
  }}
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../sw.js'),'utf8'),context)
 async function load(p,mode='same-origin'){
  const work=[]
  let res
  handlers.fetch({request:{url:origin+p,method:'GET',headers:new Headers(),mode},respondWith:r=>res=r,waitUntil:t=>work.push(t)})
  const response=await res
  await Promise.all(work)
  return response
 }
 await cache.put('/site-frame.css?v=old',new Response('old'))
 await load('/site-frame.css?v=new')
 assert.equal(requests.at(-1),'no-cache')
 assert.equal(items.size,1)
 await load('/news/','navigate')
 assert.equal(requests.at(-1),'no-cache')
 await load('/players/overseas.json')
 assert.equal(requests.at(-1),undefined)
 const start=requests.length
 for(let i=0;i<2;i++){
  await load('/assets/Changgo-96.woff2')
  await load('/news/2026-12-20/cover.webp')
  await load('/pulse/lineups.json')
 }
 assert.equal(requests.length-start,4)
 for(let i=1;i<15;i++)await load('/news/2026-12-'+String(i).padStart(2,'0')+'/cover.webp')
 assert.equal([...items.keys()].filter(k=>k.endsWith('/cover.webp')).length,12)
 offline=true
 assert.equal(await (await load('/site-frame.css?v=old')).text(),origin+'/site-frame.css?v=new')
 assert.equal(await (await load('/news/','navigate')).text(),origin+'/news/')
 assert.equal((await load('/players/overseas.json')).headers.get('X-CC-Saved'),'1')
 assert.equal((await load('/not-visited/','navigate')).status,503)
 for(const p of ['/ops/','/ops/board.js','/status/','/status/check55.js']){
  await cache.put(p,new Response('old page'))
  assert.equal(await load(p,'navigate'),undefined)
 }
})
