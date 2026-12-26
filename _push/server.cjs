'use strict'
// Run only on a private server behind a rate-limited HTTPS proxy, never on Pages.
const http=require('node:http')
const {createHash}=require('node:crypto')
const engine=require('../pulse/alerts93.js')
const origin='https://chukguchanggo.com'
const digest=s=>createHash('sha256').update(s).digest('hex')
const fail=()=>{throw Error('invalid subscription')}
function validate(s){
 if(!s||!engine.validate(s.prefs)||typeof s.mask!=='boolean'||!s.games||Array.isArray(s.games)||Object.keys(s.games).length>40)fail()
 if(s.players!==undefined&&!engine.validPlayers(s.players))fail()
 const {endpoint,keys}=s.subscription||{}
 if(typeof endpoint!=='string'||endpoint.length>3500)fail()
 const u=new URL(endpoint)
 const hosts=['fcm.googleapis.com','updates.push.services.mozilla.com','web.push.apple.com','push.services.mozilla.com']
 if(u.protocol!=='https:'||u.port||u.username||u.password||u.hash||u.pathname.length<2||
   !hosts.includes(u.hostname)&&!u.hostname.endsWith('.notify.windows.com'))fail()
 if(!/^[\w-]{87}=?$/.test(keys?.p256dh)||!/^[\w-]{22}(==)?$/.test(keys?.auth))fail()
 const games={}
 for(const [id,g] of Object.entries(s.games)){
  if(!/^\d{1,16}$/.test(id)||!engine.validGame(g)||Math.abs(engine.clock(g.t)-Date.now())>370*86400000)fail()
  games[id]={t:g.t,names:g.names}
 }
 const result={subscription:{endpoint,keys:{p256dh:keys.p256dh,auth:keys.auth}},games,mask:s.mask,prefs:s.prefs}
 if(s.players?.length)engine.selectPlayers(result,s.players,Date.now())
 return result
}
function step(s,records,now){
 const batch=[]
 for(const [id,g] of Object.entries(s.games)){
  const r=records[id]
  if(now-engine.clock(g.t)>86400000){delete s.games[id];continue}
  // Trust only a matching provider ID from the collector for message content.
  if(!engine.validGame(r)||r.source!=='FotMob'||!r.u?.endsWith('#'+id))continue
  if(g.t!==r.t){g.t=r.t;g.seen=[];delete g.goals96;delete g.sample145}
  const entries=engine.step(g,r,s.prefs,now,!g.seen)
  if(!entries.length)continue
  const body=s.mask?'새 경기 소식이 있어요.':r.names.join(' vs ')+' · '+entries.map(x=>x.message).join(' · ')
  batch.push({id,body:body.slice(0,220),url:'/live/?date='+r.t.slice(0,10)})
 }
 if(s.players?.length){
  const trusted=Object.entries(records).filter(([id,r])=>r?.source==='FotMob'&&r.u?.endsWith('#'+id))
  for(const {id,g,lines} of engine.playerAlerts(s,trusted,now)){
   const body=s.mask?'새 경기 소식이 있어요.':g.names.join(' vs ')+' · '+lines.join(' · ')
   batch.push({id,body:body.slice(0,220),url:'/live/?date='+g.t.slice(0,10)})
  }
 }
 return batch
}
function service(store,publicKey){
 return http.createServer(async(req,res)=>{
  const reply=(code,obj={})=>{res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(obj))}
  if(req.headers.origin!==origin)return reply(403)
  res.setHeader('Access-Control-Allow-Origin',origin)
  res.setHeader('Access-Control-Allow-Headers','Authorization,Content-Type')
  res.setHeader('Access-Control-Allow-Methods','GET,POST,OPTIONS')
  if(req.method==='OPTIONS')return reply(204)
  if(req.method==='GET'&&req.url==='/key')return reply(200,{publicKey})
  if(req.method!=='POST'||req.url!=='/subscriptions')return reply(404)
  if(!/^Bearer [a-f0-9-]{36}$/.test(req.headers.authorization||''))return reply(401)
  const key=digest(req.headers.authorization)
  try{
   req.setEncoding('utf8')
   let body=''
   for await(const chunk of req){body+=chunk;if(body.length>65536)return reply(413)}
   const payload=JSON.parse(body)
   if(payload.remove===true){store.erase(key);return reply(200)}
   const s=validate(payload),old=store.read(key)
   for(const [id,g] of Object.entries(s.games))if(old?.games[id]?.t===g.t){
    g.seen=old.games[id].seen;g.goals96=old.games[id].goals96;g.sample145=old.games[id].sample145
   }
   if(old?.players&&JSON.stringify(s.players)===JSON.stringify(old.players)){
    s.playerGames=old.playerGames
    if(payload.renewPlayers!==true)s.playerSince=old.playerSince
   }
   store.put(key,s)
   reply(200)
  }catch{reply(400)}
 })
}
function database(path){
 const {DatabaseSync}=require('node:sqlite')
 const db=new DatabaseSync(path)
 db.exec('CREATE TABLE IF NOT EXISTS devices (id TEXT PRIMARY KEY, data TEXT NOT NULL, rev INTEGER NOT NULL)')
 const read=db.prepare('SELECT data FROM devices WHERE id=?')
 const erase=db.prepare('DELETE FROM devices WHERE id=? AND (? IS NULL OR rev=?)')
 const put=db.prepare('INSERT INTO devices VALUES(?,?,1) ON CONFLICT(id) DO UPDATE SET data=excluded.data,rev=rev+1')
 const update=db.prepare('UPDATE devices SET data=?,rev=rev+1 WHERE id=? AND rev=?')
 return {
  read:k=>JSON.parse(read.get(k)?.data||'null'),
  erase:(k,r=null)=>erase.run(k,r,r), put:(k,v)=>put.run(k,JSON.stringify(v)),
  list:()=>db.prepare('SELECT * FROM devices').all(),
  update:(k,v,r)=>update.run(JSON.stringify(v),k,r)
 }
}
async function dispatch(store,send,feed,now){
 for(const {id,data,rev} of store.list()){
  const s=JSON.parse(data)
  try{
   const entries=step(s,feed,now)
   if(!Object.keys(s.games).length&&!s.players?.length){store.erase(id,rev);continue}
   for(const message of entries){
    await send(s.subscription,JSON.stringify(message),{TTL:90,timeout:5000})
   }
   if(JSON.stringify(s)!==data)store.update(id,s,rev)
  }catch(e){
   if([404,410].includes(e.statusCode))store.erase(id,rev)
   else console.warn('Delivery deferred',e.statusCode||'unavailable')
  }
 }
}
if(require.main===module){
 const cfg=process.env
 for(const key of ['VAPID_SUBJECT','VAPID_PUBLIC_KEY','VAPID_PRIVATE_KEY','PUSH_DB'])if(!cfg[key])throw Error('Missing '+key)
 const webpush=require('web-push')
 webpush.setVapidDetails(cfg.VAPID_SUBJECT,cfg.VAPID_PUBLIC_KEY,cfg.VAPID_PRIVATE_KEY)
 process.umask(0o077)
 const store=database(cfg.PUSH_DB)
 service(store,cfg.VAPID_PUBLIC_KEY).listen(Number(cfg.PORT||8080),'127.0.0.1')
 const tick=async()=>{
  try{
   const now=Date.now(),url=origin+'/pulse/lineups.json?m='+Math.floor(now/60000)
   const r=await fetch(url,{signal:AbortSignal.timeout(9000),redirect:'error'})
   if(!r.ok)throw Error()
   const feed=await r.json()
   if(!feed?._meta?.form)throw Error()
   await dispatch(store,(...args)=>webpush.sendNotification(...args),feed,now)
  }catch{console.warn('Match feed unavailable')}
  finally{setTimeout(tick,30000)}
 }
 tick()
}
module.exports={validate,step,dispatch,service,database}
