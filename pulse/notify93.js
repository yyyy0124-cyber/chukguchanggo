;(()=>{
 'use strict'
 const engine=window.ccAlerts93,day=window.ccDay
 if(!engine||window.ccNotify93)return
 const key='cc.events93',titles=['경기 시작 전','선발 명단 발표','한국 선수 선발·교체 출전','득점','도움','경기 종료','한국 선수 평점 공개']
 const endpoint=document.querySelector('meta[name="cc-push-api"]')?.content
 const node=(tag,text,cls)=>{const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n}
 const action=(title,fn)=>{const b=node('button',title);b.type='button';b.onclick=fn;return b}
 const read=()=>{
  try{
   const o=JSON.parse(localStorage.getItem(key))
   if(engine.validate(o?.prefs,true)&&o.games){
    if(!day&&o.players?.length&&(!engine.validPlayers(o.players)||!Number.isFinite(o.playerSince)||Date.now()-o.playerSince>=30*86400000))engine.selectPlayers(o,[],Date.now())
    return o
   }
  }catch{}
  return {games:{},prefs:{lead:30,quiet:false,kinds:[...engine.kinds]}}
 }
 const write=o=>{try{localStorage.setItem(key,JSON.stringify(o));return true}catch{return false}}
 // This opt-in is for the open page. It neither requests device permission
 // nor adds television listings to the separate push subscription.
 const broadcastKey='cc.broadcast152'
 function broadcast(calendar,guide,watched,init=false){
  const tv=window.ccBroadcast,o=read()
  if(!tv||!engine.broadcastAlerts||o.prefs.broadcast!==true||!init&&document.hidden)return []
  try{
   const raw=localStorage.getItem(broadcastKey),history=JSON.parse(raw)||{}
   const changes=engine.broadcastAlerts(o,calendar,guide,tv,history,watched,Date.now(),init)
   const next=JSON.stringify(history)
   if(next!==raw)localStorage.setItem(broadcastKey,next)
   return changes
  }catch{return []}
 }
 async function primeBroadcast(o){
  if(!o.prefs.broadcast||!Object.keys(o.games).length&&!o.players?.length){
   try{localStorage.removeItem(broadcastKey)}catch{}
   return
  }
  const current=window.ccBroadcast?.current
  if(current){broadcast(current.data,current.guide,{},true);return}
  // A player profile may not load the viewing guide. Establish its baseline
  // only after an explicit save. A failed read stays silent until a fresh one.
  try{
   if(!window.ccBroadcast)await import('/pulse/broadcast.js?v=163')
   const tv=window.ccBroadcast
   if(!tv||tv.current)return
   const data=await tv.json('/teams/data41/subscriptions/index.json')
   if(!data.saved&&!tv.current&&read().prefs.broadcast)await tv.load(data)
  }catch{}
 }
 const hidden=()=>{try{return !!JSON.parse(localStorage.getItem('cc.spoiler.v1'))?.on}catch{return false}}
 const route=(id,g)=>/^\/(?:match|live)\/\?/.test(g.url)?g.url:'/live/?date='+g.t.slice(0,10)
 const data=()=>day?.snapshot()||new Map()
 let fallback,loading,requested
 const calendar=()=>window.ccMatchPicks?.schedule||window.ccKickoff?.schedule||window.ccBroadcast?.current?.data||fallback
 const statuses=()=>window.ccLineups?.records?.()?._meta?.statuses159
 const api=async (path,options)=>{
  if(!/^https:\/\/[^/]+(?:\/[^?#]*)?$/.test(endpoint))throw Error()
  const r=await fetch(endpoint+path,{...options,credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(10000)})
  if(!r.ok)throw Error()
  return r.json()
 }
 async function sync(o,renewPlayers){
  const reg=await navigator.serviceWorker.register('/sw.js')
  await navigator.serviceWorker.ready
  const sub=await reg.pushManager.getSubscription()
  let subscription=sub
  if(o.push&&!sub){
   const {publicKey}=await api('/key')
   const bytes=Uint8Array.from(atob(publicKey.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))
   subscription=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:bytes})
  }
  if(!o.device)o.device=crypto.randomUUID()
  const {lead,quiet,kinds}=o.prefs
  const payload=o.push?{subscription,prefs:{lead,quiet,kinds},games:Object.fromEntries(Object.entries(o.games).map(([k,{names,t}])=>[k,{names,t}])),players:o.players,renewPlayers,mask:hidden()}:{remove:true}
  await api('/subscriptions',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+o.device},body:JSON.stringify(payload)})
  if(!o.push&&sub)await sub.unsubscribe()
 }
 const modal=node('dialog',null,'notify93')
 modal.setAttribute('aria-labelledby','alertTitle93');document.body.append(modal)
 function open(id,r,single){
  if(single&&(!engine.validPlayers([single.id])||!single.name))return
  const personal=id===null
  if(!personal&&(!/^\d+$/.test(id)||!engine.validGame(r)))return
  const o=read(),p=o.prefs
  modal.replaceChildren()
  const h=node('h2',single?single.name+' 알림':personal?'관심 선수 알림':'경기 알림');h.id='alertTitle93'
  const intro=node('p',single?'소속팀 경기와 '+single.name+' 선수의 출전·득점 등 선택한 소식을 알려드려요.':personal?'저장한 날부터 30일 동안 소속팀 경기를 알려드려요. 득점·도움·평점은 선택한 선수 기록만 받아요.':r.names.join(' vs ')+' · '+r.t.slice(5).replace('T',' '))
  const form=node('div',null,'choices93')
  function check(title,on){
   const label=node('label'),box=node('input');box.type='checkbox';box.checked=on;label.append(box,document.createTextNode(title));form.append(label);return box
  }
  const selected=new Set(o.players||[]),picker=node('div',null,'picker125')
  if(personal&&!single){
   const count=node('strong'),roster=node('div',null,'roster125')
   const refresh=()=>{count.textContent='선택 '+selected.size+'명'}
   refresh()
   picker.append(count,roster)
   roster.textContent='선수 명단을 불러오는 중…'
   const favorites=new Set()
   for(const k of ['cc.favoritePlayers.v1','cc.favoriteAtlas.v1']){
    try{for(const slug of JSON.parse(localStorage.getItem(k)||'[]'))favorites.add(slug)}catch{}
   }
   fetch('/player-photos/catalog.json').then(res=>res.json()).then(catalog=>{
    const ids=Object.keys(catalog)
    if(!ids.length||!engine.validPlayers(ids))throw Error()
    roster.replaceChildren()
    const rank=k=>selected.has(k)?2:favorites.has(k)?1:0
    for(const k of ids.sort((a,b)=>rank(b)-rank(a)||catalog[a].name.localeCompare(catalog[b].name,'ko'))){
     const label=node('label'),box=node('input')
     box.type='checkbox';box.value=k;box.checked=selected.has(k)
     box.onchange=()=>{if(box.checked)selected.add(k);else selected.delete(k);refresh()}
     label.append(box,document.createTextNode(catalog[k].name+(calendar()?.players?.[k]===null?' · 팀 미정':'')))
     roster.append(label)
    }
    if(ids.some(k=>favorites.has(k)))picker.insertBefore(action('관심 선수 추가',()=>{
     for(const box of roster.querySelectorAll('input'))if(favorites.has(box.value)&&!box.checked)box.click()
    }),roster)
   }).catch(()=>{roster.textContent='선수 명단을 불러오지 못했어요. 잠시 후 다시 열어 주세요.'})
  }
  const boxes=engine.kinds.map((k,i)=>check(titles[i],p.kinds.includes(k)))
  const lead=node('select');lead.setAttribute('aria-label','경기 시작 전 알림 시간')
  for(const t of [10,30,60])lead.add(new Option(t+'분 전',t))
  lead.value=p.lead
  boxes[0].parentNode.append(lead)
  const quiet=check('23시~7시 알림 끄기 (한국시간)',p.quiet)
  const schedule=check('중계 확정·변경·취소와 시청 링크 (사이트 이용 중)',p.broadcast===true)
  const push=check('사이트를 닫아도 알림 받기',!!o.push)
  push.disabled=!endpoint||!window.Notification||!window.PushManager||!navigator.serviceWorker
  const note=node('p',personal&&!endpoint?'시간과 항목은 경기·선수 알림에 함께 적용돼요. 같은 경기에 두 알림을 켜면 경기별 알림을 우선해요.':!endpoint?'시간과 항목은 경기·선수 알림에 함께 적용돼요. 홈, 경기센터, 경기 상세, 중계 또는 해외파 현황판을 열어 두면 알림을 받아요.':'알림 항목과 시간 설정은 저장한 모든 경기에 적용돼요. 사이트를 닫고 받으려면 기기 알림을 허용하세요.')
  const status=node('p');status.setAttribute('role','status')
  const controls=node('div',null,'actions93')
  const cancel=action('닫기',()=>modal.close())
  const existing=single?o.players?.includes(single.id):personal?o.players?.length:o.games[id]
  const save=action(existing?'변경 저장':'알림 저장',()=>update(false))
  controls.append(cancel,save)
  const remove=action(personal&&!single?'선수 알림 해제':'알림 해제',()=>update(true))
  if(existing)controls.prepend(remove)
  const registered=node('details'),ids=Object.keys(o.games).filter(k=>k!==id)
  registered.append(node('summary','다른 알림 경기 '+ids.length))
  for(const k of ids)registered.append(action(o.games[k].names.join(' vs '),()=>open(k,o.games[k])))
  modal.append(h,intro)
  if(personal){
   if(existing)modal.append(node('p',new Date(o.playerSince+30*86400000+32400000).toISOString().slice(0,10)+'까지'+(single?'':' · 다시 저장하면 오늘부터 30일간 이어져요.')))
   if(!single)modal.append(picker)
   else modal.append(node('p','이 설정을 저장하면 같은 기기의 선수 알림이 모두 30일간 유지돼요. 관심 목록은 그대로예요.'))
  }
  if(personal&&!endpoint)modal.append(node('p','홈, 경기센터, 경기 상세, 중계 또는 오늘의 해외파를 열어 둔 동안만 알림을 받아요.','notice125'))
  controls.prepend(status)
  modal.append(form,note,controls)
  if(ids.length&&!single)modal.append(registered)
  if(!document.getElementById('alerts128')){
   const manage=node('a','전체 알림 관리 →','allAlerts128')
   manage.href='/my/#alerts128';modal.append(manage)
  }
  if(!modal.open)modal.showModal()
  modal.scrollTop=0
  async function update(deleting){
   const v=read(),was=v.push
   if(deleting){
    if(single){
     const rest=(v.players||[]).filter(k=>k!==single.id)
     if(rest.length)v.players=rest
     else engine.selectPlayers(v,[],Date.now())
    }else if(personal)engine.selectPlayers(v,[],Date.now())
    else delete v.games[id]
   }
   else{
    const prefs={lead:+lead.value,quiet:quiet.checked,kinds:engine.kinds.filter((_,i)=>boxes[i].checked)}
    if(schedule.checked)prefs.broadcast=true
    if(!engine.validate(prefs,true)){status.textContent='받을 알림을 하나 이상 골라 주세요.';return}
    if(push.checked&&!push.disabled&&!prefs.kinds.length){status.textContent='중계 소식은 사이트에서만 받아요. 기기 알림을 쓰려면 다른 항목도 골라 주세요.';return}
    v.prefs=prefs
    if(personal){
     const next=single?[...new Set([...(v.players||[]),single.id])]:[...selected]
     if(!next.length){status.textContent='알림 받을 선수를 골라 주세요.';return}
     if(!engine.validPlayers(next)){status.textContent='선수 목록을 다시 확인해 주세요.';return}
     const before=v.playerGames||{}
     const same=next.length===v.players?.length&&next.every(k=>v.players.includes(k))
     engine.selectPlayers(v,next,Date.now())
     if(same)v.playerGames=before
     else{
      engine.playerAlerts(v,data(),Date.now(),undefined,calendar(),window.ccBroadcast,statuses())
      for(const [key,g] of Object.entries(v.playerGames||{})){
       if(!before[key]?.seen?.includes('start'))g.seen=g.seen.filter(k=>k!=='start')
      }
     }
    }else{
     if(!v.games[id]&&Object.keys(v.games).length>=40){status.textContent='알림은 40경기까지 저장할 수 있어요.';return}
     const saved=v.games[id]?.t===r.t?v.games[id]:null
     const g={...saved,t:r.t,names:r.names,url:r.url||(r.c&&day?day.href(id,r):'/live/?date='+r.t.slice(0,10)),seen:saved?.seen||[]}
     v.games[id]=g
     const init=engine.step(g,data().get(id),prefs,Date.now(),true)
     if(init.length)g.seen=g.seen.filter(k=>k!=='start')
    }
   }
   v.push=!!(!push.disabled&&push.checked&&(Object.keys(v.games).length||v.players?.length))
   if(v.push||was){
    save.disabled=remove.disabled=true
    try{
     if(v.push&&await Notification.requestPermission()!=='granted')throw Error()
     await sync(v,personal&&!deleting)
    }catch{status.textContent='푸시 설정을 저장하지 못했어요. 연결과 권한을 확인해 주세요.';return}
    finally{save.disabled=remove.disabled=false}
   }
   if(!write(v)){status.textContent='이 브라우저에서 저장할 수 없어요.';return}
   primeBroadcast(v)
   modal.close();paint();tick()
   document.dispatchEvent(new Event('cc-alerts128'))
  }
 }
 function paint(){
  const {games:ids,players}=read()
  if(trigger)trigger.textContent='관심 선수 알림'+(players?.length?' · '+players.length+'명':'')
  for(const b of document.querySelectorAll('[data-alert93]')){
   const on=!!ids[b.dataset.alert93]
   const t=on?'알림 켜짐':'알림 설정'
   if(b.textContent!==t)b.textContent=t
   b.setAttribute('aria-pressed',String(on))
  }
 }
 function fire(){
  const o=read(),now=Date.now(),changes=[]
  if(!Object.keys(o.games).length&&!o.players?.length)return
  const before=JSON.stringify(o),matches=data(),book=calendar(),holds=statuses()
  const kickoff=window.ccKickoff
  let reminders={}
  try{reminders=kickoff?.read()||JSON.parse(localStorage.getItem('cc.matchAlerts.v1'))||{}}catch{}
  let flagged=false
  // The calendar owns the kickoff reminder, including its chosen lead time.
  // For other events, whichever feed confirms it first marks it as delivered.
  function deliver(id,r,e){
   const k=kickoff?.find?.(id,r,reminders)||id,sub=reminders[k]
   if(!sub||r?.t&&sub.kick&&sub.kick!==engine.clock(r.t))return true
   if(sub.suspended)return false
   if(e.kind==='start')return false
   const flag=e.kind==='lineup'?'lineup':e.kind==='final'?'done':null
   if(!flag)return true
   if(sub[flag])return false
   if(kickoff){sub[flag]=true;flagged=true}
   return true
  }
  for(const [id,g] of Object.entries(o.games)){
   if(!engine.validGame(g)){delete o.games[id];continue}
   const r=matches.get(id)
   if(!engine.reschedule(g,id,r,book,holds))continue
   if(now-engine.clock(g.t)>86400000){delete o.games[id];continue}
   if(o.push)continue
   const active=r?.t===g.t?r:null
   const events=engine.step(g,active,o.prefs,now)
   if(events.length){
    const lines=events.filter(e=>deliver(id,active||g,e)).map(e=>e.message)
    if(lines.length)changes.push({id,g,lines})
   }
  }
  if(o.push&&o.players?.length&&now-o.playerSince>=30*86400000){
   engine.selectPlayers(o,[],now)
   if(!Object.keys(o.games).length)o.push=false
  }
  if(!o.push)changes.push(...engine.playerAlerts(o,matches,now,deliver,book,window.ccBroadcast,holds))
  if(before===JSON.stringify(o)||!write(o))return
  if(flagged)kickoff.write(reminders)
  for(const {id,g,lines} of changes){
   const msg=node('a',g.names.join(' vs ')+' · '+(hidden()?'새 경기 소식이 있어요.':lines.join(' · ')))
   const r=matches.get(id)
   msg.href=!g.url&&r?.c?route(id,{...g,url:day.href(id,r)}):route(id,g)
   tray.append(msg);setTimeout(()=>msg.remove(),20000)
  }
  paint()
 }
 const tray=node('aside',null,'tray93');tray.setAttribute('aria-live','polite');document.body.append(tray)
 function tick(){
  if(!day)return
  const o=read()
  if(!Object.keys(o.games).length&&!o.players?.length)return
  // A stored start may already be due on first paint. Join the calendar read
  // before using its previous date, including pages without a TV panel.
  if(!calendar()||calendar()===fallback){
   if(document.readyState==='loading'||loading)return
   const tv=window.ccBroadcast
   if(tv?.json&&(!requested||Date.now()-requested>=300000)){
    requested=Date.now()
    loading=tv.json('/teams/data41/subscriptions/index.json').then(data=>{if(data?.events)fallback=data})
     .catch(()=>{}).finally(()=>{loading=null;tick()})
    return
   }
  }
  if(navigator.locks)navigator.locks.request('cc-events93',{ifAvailable:true},l=>{if(l)fire()})
  else fire()
 }
 const list=document.querySelector('#games39')
 function mount(){
  if(list)for(const a of list.querySelectorAll('.game39 a.tile38:not([data-phase="post"])')){
   const article=a.closest('.game39')
   if(article.querySelector('.alarm93'))continue
   const q=new URL(a.href).searchParams
   const id=q.get('day')||q.get('game')||q.get('match')||q.get('fixture')
   if(!/^\d+$/.test(id))continue
   const b=action('알림 설정',()=>{
    const r=data().get(id)||{names:[...a.querySelectorAll('.side38')].map(s=>[...s.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join('').trim()),t:a.dataset.kick}
    open(id,{...r,url:a.pathname+a.search})
   })
   b.className='alarm93';b.dataset.alert93=id;article.append(b)
  }
  paint()
 }
 let frame
 const schedule=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(mount)}
 if(list)new MutationObserver(schedule).observe(list,{childList:true})
 const trigger=document.getElementById('player-alerts')
 if(trigger){
  trigger.onclick=()=>open(null)
  if(location.hash==='#player-alerts')open(null)
 }
 window.ccNotify93={open,paint,openPlayer:(id,name)=>open(null,null,{id,name}),settings:read,broadcast}
 for(const e of ['DOMContentLoaded','cc-day','cc-live-tick','cc-match-picks'])document.addEventListener(e,tick)
 window.addEventListener('storage',paint)
 if(day)setInterval(tick,15000)
 const resumeGuide=()=>{if(!document.hidden&&read().prefs.broadcast)window.ccBroadcast?.notifyCurrent?.()}
 document.addEventListener('visibilitychange',resumeGuide)
 resumeGuide()
 mount();tick()
})()
