// Local kickoff reminders. No permission prompt until the visitor chooses a match.
;(()=>{
 'use strict'
 const key='cc.matchAlerts.v1',future='/teams/data41/subscriptions/index.json'
 const kst=t=>/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(t)?Date.parse(t+':00+09:00'):NaN
 const offset=n=>[10,30,60].includes(Number(n))?Number(n):60
 const due=(a,now)=>!!a&&a.kick>now&&a.kick-now<=offset(a.lead)*60000&&a.sent!==a.kick&&!a.suspended&&!a.start&&!a.done
 // Resolve aliases only with a verified pair. Equal kickoff times alone are common.
 function groups(feed,stored,guide,records={}){
  const ids=new Map()
  if(!guide?.fixtureIds||!feed?.events)return ids
  const keys=guide.savedIds||guide.fixtureIds
  for(const k of Object.keys(stored)){
   if(ids.has(k))continue
   let list=keys(feed,k,records?.[k])
   // On the calendar and ordinary pages no lineups feed is loaded. A legacy
   // numerical reminder may still match exactly one verified player fixture.
   const old=stored[k]
   if(list.length===1&&!records?.[k]&&!feed.events[k]&&/^\d+$/.test(k)&&old?.title&&Number.isFinite(old.kick)){
    const hits=new Set()
    for(const [eventId,row] of Object.entries(feed.events)){
     if(!row[4]&&old.title===row[5]&&kst(row[0])===old.kick)hits.add(guide.fixtureIds(feed,eventId)[0])
    }
    if(hits.size===1){
     const [id]=hits,verified=keys(feed,id)
     if((verified.length>1||feed.events[id][2])&&verified.every(x=>!/^\d+$/.test(x)))list=[...verified,k]
    }
   }
   if(list.length>1)for(const alias of list)ids.set(alias,list[0])
  }
  return ids
 }
 function compact(stored,aliases){
  const out=Object.create(null)
  // Preserve the reminder already sent and never elevate an opt-out.
  for(const [key,v] of Object.entries(stored)){
   if(!v||typeof v!=='object'||!Number.isFinite(v.kick)){out[key]=v;continue}
   const id=aliases.get(key)||key
   const old=out[id]
   if(!old||old.kick!==v.kick){
    if(!old||id===key)out[id]={...v}
    continue
   }
   const winner=offset(v.lead)>offset(old.lead)?v:old
   const entry={...winner,os:!!(v.os&&old.os)}
   if(v.sent===v.kick||old.sent===v.kick)entry.sent=v.kick
   for(const flag of ['lineup','start','done'])if(old[flag]||v[flag])entry[flag]=true
   out[id]=entry
  }
  return out
 }
 function lookup(stored,id,r,feed,guide){
  const keys=feed&&guide?.fixtureIds?(guide.savedIds||guide.fixtureIds)(feed,id,r):[id]
  const stamp=r?.t?kst(r.t):null
  for(const key of new Set([id,...keys])){
   const value=stored[key]
   if(value&&(!stamp||!value.kick||value.kick===stamp))return key
  }
  // Before the calendar arrives a saved reminder may already own this kickoff.
  if(!stamp||r?.names?.length!==2)return
  const pair=s=>String(s||'').normalize('NFKC').replace(/\s/g,'').toLowerCase()
  const title=pair(r.names.join(' vs '))
  const candidates=Object.keys(stored).filter(k=>stored[k]?.kick===stamp&&pair(stored[k].title)===title)
  if(candidates.length===1)return candidates[0]
 }
 function align(stored,feed,statuses){
  for(const [id,v] of Object.entries(stored)){
   if(!v||!Number.isFinite(v.kick))continue
   const row=feed?.events?.[id]||feed?.events?.[feed?.aliases?.[id]]
   if(!row){if(statuses?.[id])v.suspended=true;continue}
   const time=kst(row[0])
   if(row[4]||!Number.isFinite(time)){v.suspended=true;continue}
   if(feed.saved)continue
   if(v.suspended)delete v.suspended
   v.url=row[6];v.title=row[5]
   if(time!==v.kick){
    v.kick=time;delete v.start;delete v.done;delete v.sent;delete v.lineup
   }
  }
  return stored
 }
 if(typeof module!=='undefined'&&module.exports){module.exports={due,offset,kst,groups,compact,lookup,align};return}
 if(window.ccKickoff)return
 const raw=()=>{try{const a=JSON.parse(localStorage.getItem(key));if(a&&typeof a==='object'&&!Array.isArray(a))return a}catch{}return {}}
 const aliases=a=>groups(feed,a,window.ccBroadcast,window.ccLineups?.records?.())
 const read=(a=raw())=>align(compact(a,aliases(a)),feed,window.ccLineups?.records?.()?._meta?.statuses159)
 const find=(id,r,a=read())=>lookup(a,id,r,feed,window.ccBroadcast)
 const write=a=>{try{localStorage.setItem(key,JSON.stringify(a));document.dispatchEvent(new Event('cc-kickoffs128'));return true}catch{return false}}
 const lead=()=>{try{return offset(localStorage.getItem('cc.leadMinutes'))}catch{return 60}}
 function choose(n){try{localStorage.setItem('cc.leadMinutes',offset(n))}catch{}}
 function selector(value=lead()){
  const s=document.createElement('select')
  s.setAttribute('aria-label','경기 시작 전 알림 시간')
  for(const n of [10,30,60])s.add(new Option((n===60?'1시간':n+'분')+' 전',String(n)))
  s.value=String(offset(value));s.onchange=()=>choose(s.value)
  return s
 }
 function show(id,a){
  const minutes=Math.ceil((a.kick-Date.now())/60000)
  const message='경기 시작 '+minutes+'분 전'
  const link=document.createElement('a')
  link.setAttribute('role','status')
  link.style.cssText='position:fixed;bottom:calc(86px + env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);background:#063e35;color:#fff;z-index:50000;padding:14px 18px;border-radius:16px;box-shadow:0 5px 22px #0003;width:min(370px,90vw);font:650 15px/1.5 system-ui;text-align:center'
  link.href=/^\/(?:match|live|my)\//.test(a.url)?a.url:'/match/?game='+encodeURIComponent(id)
  link.textContent=a.title+' · '+message
  document.querySelectorAll('[data-kick-notice]').forEach((n,i)=>n.style.bottom=(166+i*80)+'px')
  link.dataset.kickNotice=id
  document.body.append(link);setTimeout(()=>link.remove(),20000)
  if(a.os&&window.Notification?.permission==='granted'&&navigator.serviceWorker)navigator.serviceWorker.getRegistration().then(r=>r?.showNotification(a.title,{body:message,tag:'kick-'+id,icon:'/icon-192.png',data:{url:link.href}})).catch(()=>{})
 }
 let feed,loaded=0,busy=false
 function apply(data){
  if(!data?.events||data.saved&&feed&&!feed.saved)return
  feed=data;loaded=Date.now()
 }
 function fire(){
  const prior=raw(),a=read(prior),now=Date.now(),messages=[]
  let changed=JSON.stringify(prior)!==JSON.stringify(a)
  for(const [id,v] of Object.entries(a)){
   if(!v||!Number.isFinite(v.kick))continue
   if(due(v,now)){
    v.sent=v.kick;changed=true;messages.push([id,v])
   }
   if(!v.suspended&&now-v.kick>86400000){delete a[id];changed=true}
  }
  if(changed&&write(a))for(const pair of messages)show(...pair)
 }
 async function tick(){
  if(busy||!Object.keys(read()).length)return
  busy=true
  try{
   if(Date.now()-loaded>300000){
    try{
     if(window.ccBroadcast?.json)apply(await window.ccBroadcast.json(future))
     else{
      const res=await fetch(future,{cache:'no-cache',signal:AbortSignal.timeout(6000)})
      if(res.ok){
       const data=await res.json()
       if(res.headers.get('X-CC-Saved')==='1')data.saved=true
       apply(data)
      }
     }
    }catch{}
    loaded=Date.now()
   }
   if(!window.ccBroadcast&&Object.keys(raw()).some(id=>/^p[a-z0-9]+$/.test(id))){
    try{await import('/pulse/broadcast.js?v=163')}catch{}
   }
   if(navigator.locks)await navigator.locks.request('cc-kickoff',fire)
   else fire()
  }finally{busy=false}
 }
 async function toggle(id,title,kick,url,minutes){
  const current=read()
  id=aliases({[id]:{kick,title}}).get(id)||id
  const remove=!!current[id]
  let os=false
  if(!remove&&navigator.serviceWorker&&window.Notification){
   try{os=await Notification.requestPermission()==='granted';if(os)await navigator.serviceWorker.register('/sw.js')}catch{os=false}
  }
  const a=read()
  if(remove)delete a[id]
  else a[id]={title,kick,url,lead:offset(minutes),os}
  const ok=write(a)
  if(ok)tick()
  return ok
 }
 window.ccKickoff={read,write,find,lead,choose,selector,tick,apply,toggle,kst,get schedule(){return feed}}
 setInterval(tick,15000)
 addEventListener('pageshow',tick)
 addEventListener('storage',e=>{if(e.key===key)tick()})
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick()})
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',tick)
 else tick()
})()
