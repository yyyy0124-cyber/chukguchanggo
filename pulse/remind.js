// Local kickoff reminders. No permission prompt until the visitor chooses a match.
;(()=>{
 'use strict'
 const key='cc.matchAlerts.v1',future='/teams/data41/subscriptions/index.json'
 const kst=t=>/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(t)?Date.parse(t+':00+09:00'):NaN
 const offset=n=>[10,30,60].includes(Number(n))?Number(n):60
 const due=(a,now)=>!!a&&a.kick>now&&a.kick-now<=offset(a.lead)*60000&&a.sent!==a.kick&&!a.suspended&&!a.start&&!a.done
 if(typeof module!=='undefined'&&module.exports){module.exports={due,offset,kst};return}
 if(window.ccKickoff)return
 const read=()=>{try{const a=JSON.parse(localStorage.getItem(key));if(a&&typeof a==='object'&&!Array.isArray(a))return a}catch{}return {}}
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
  feed=data;loaded=Date.now()
 }
 function fire(){
  const a=read(),now=Date.now(),messages=[]
  let changed=false
  for(const [id,v] of Object.entries(a)){
   if(!v||!Number.isFinite(v.kick))continue
   const row=feed?.events?.[id]
   if(row){
    const suspended=!!row[4]||!Number.isFinite(kst(row[0]))
    if(!!v.suspended!==suspended){v.suspended=suspended;changed=true}
    if(!suspended&&kst(row[0])!==v.kick){
     v.kick=kst(row[0]);v.url=row[6];v.title=row[5];delete v.start;delete v.done;delete v.sent;changed=true
    }
   }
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
     const res=await fetch(future,{cache:'no-cache',signal:AbortSignal.timeout(6000)})
     if(res.ok)apply(await res.json())
    }catch{}
    loaded=Date.now()
   }
   if(navigator.locks)await navigator.locks.request('cc-kickoff',fire)
   else fire()
  }finally{busy=false}
 }
 async function toggle(id,title,kick,url,minutes){
  const remove=!!read()[id]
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
 window.ccKickoff={read,write,lead,choose,selector,tick,apply,toggle,kst}
 setInterval(tick,15000)
 addEventListener('pageshow',tick)
 addEventListener('storage',e=>{if(e.key===key)tick()})
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick()})
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',tick)
 else tick()
})()
