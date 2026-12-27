(()=>{
 'use strict'
 const fixtures=new Map(Object.entries(window.ccPulse?.games||{})),local=new Map()
 const cups=new Map()
 // Match time is local to Korea. Check times carry a timezone or an epoch.
 function stamp(value){
  const ms=typeof value==='number'?value:typeof value==='string'&&/(?:Z|[+-]\d\d:\d\d)$/.test(value)?Date.parse(value):NaN
  if(!Number.isFinite(ms)||ms>Date.now()+60000||ms<=0)return '확인 시각 미상'
  const kst=new Date(ms+32400000).toISOString()
  return kst.slice(5,10).replace('-','.')+' '+kst.slice(11,16)+' 확인 (한국시간)'
 }
 const repository='https://raw.githubusercontent.com/yyyy0124-cyber/chukguchanggo/'
 const feedRoot=repository+'main/pulse/'
 const liveRoot=repository+'live-scores-147/pulse/'
 const origin=feedRoot+'lineups.json'
 const node=(tag,text,cls)=>{
  const n=document.createElement(tag)
  if(text!=null)n.textContent=text
  if(cls)n.className=cls
  return n
 }
 const delta=g=>(Date.now()-Date.parse(g[0]+':00+09:00'))/60000
 const near=g=>g&&!g[3].length&&delta(g)>=-120&&delta(g)<=300
 const valid=l=>Array.isArray(l)&&l.length===2&&l.every(s=>Array.isArray(s)&&typeof s[0]==='string'&&s[0].length<=15&&Array.isArray(s[1])&&s[1].length===11&&s[1].every(p=>Array.isArray(p)&&/^\d{0,3}$/.test(p[0])&&typeof p[1]==='string'&&p[1].trim()&&p[1].length<=90))
 const partial=r=>Array.isArray(r?.partialXI)&&r.partialXI.length===2&&r.partialXI.filter(Boolean).length===1&&r.partialXI.every(x=>x===null||valid([x,x]))
 const minute=r=>{
  if(r.clock==='HT')return 4599
  const m=String(r.clock||'').replace(/[\s\u200e\u200f'’′]/g,'').match(/^(\d{1,3})(?:\+(\d{1,2}))?$/)
  return m?+m[1]*100+Number(m[2]||0):NaN
 }
 let records={},bound,loaded=0,inFlight,queued,lastMirror=0,fullAt=0
 function read(key){
  const g=fixtures.get(key)
  const r=records[key]
  if(!near(g)&&!(g&&bound?.key===key&&(r?.state==='post'||r?.state==='in'&&delta(g)>=0&&delta(g)<=300)))return
  const verified=r&&Date.parse(r.at)<=Date.now()+60000&&r.t===g[0]&&r.a===g[1]&&r.b===g[2]&&r.c===g[4]&&r.source==='FotMob'
  if(verified&&valid(r.l))return r
  const alt=local.get(key)
  if(r?.state!=='post'&&alt&&Date.now()-Date.parse(alt.at)<120000)return alt
  if(verified&&partial(r))return r
 }
 const domestic=new Map()
 function registerDomestic(rows){
  const wasMissing=[...domestic].some(([id,g])=>near(g)&&!records[id])
  domestic.clear()
  for(const [id,r] of rows)domestic.set(id,r.fixture)
  if(!wasMissing&&[...domestic].some(([id,g])=>near(g)&&!records[id]))tick(true)
 }
 function registerCup(code,d){
  cups.set(code,d.teams)
  for(const [t,a,b,y,r,u] of d.games){
   const key=u.split('#').pop()
   if(/^\d+$/.test(key))fixtures.set(key,[t,a,b,y,code,r,u])
  }
  window.ccLive?.registerCup?.(code,d)
  document.dispatchEvent(new Event('cc-fixtures67'))
  tick()
 }
 function paint(row){
  const key=row.dataset.xiGame,r=read(key),old=row.querySelector('.xi37')
  if(r&&!old){
   const label=node('em',valid(r.l)?'선발 확정':'한 팀 선발 확인','xi37')
   if(row.matches('.m-row,.match26'))row.append(label)
   else (row.lastElementChild||row).append(label)
   if(row.dataset.xiCup){
    row.href='/match/?game='+key+'&cup='+row.dataset.xiCup
    row.removeAttribute('target')
   }
  }else if(r&&old){
   old.textContent=valid(r.l)?'선발 확정':'한 팀 선발 확인'
  }else if(!r&&old){
   old.remove()
   if(row.dataset.xiCup){row.href='https://www.fotmob.com'+fixtures.get(key)[6];row.target='_blank'}
  }
 }
 function mark(row,key,cup){
  if(!/^\d+$/.test(key))return
  row.dataset.xiGame=key
  if(cup)row.dataset.xiCup=cup
  paint(row)
 }
 function display(){
  if(!bound)return
  const {panel,key,names}=bound,r=read(key)
  if(!r){
   if(bound.signature&&near(fixtures.get(key))){
    panel.replaceChildren(node('h2','선발 명단'),node('p','공식 선발 발표를 기다리고 있습니다.'))
    document.querySelector('.link37')?.remove();bound.signature=''
   }
   return
  }
  const full=valid(r.l),sides=full?r.l:r.partialXI
  const signature=JSON.stringify([sides,r.source,r.state,r.xiUrl,r.at])
  if(signature===bound.signature)return
  bound.signature=signature
  document.getElementById('expected34')?.remove()
  const list=node('div',null,'squad33')
  for(const [i,side] of sides.entries()){
   const col=node('div')
   if(!side){
    col.append(node('h3',names[i]),node('p',r.state==='post'?'선발 명단을 확인하지 못했습니다.':'선발 명단 확인 중'))
    list.append(col);continue
   }
   const [shape,players]=side
   col.append(node('h3',names[i]),node('strong',shape))
   for(const [no,player] of players){
    const line=node('div')
    line.append(node('b',no),window.ccPlayerName?.(player)||player);col.append(line)
   }
   list.append(col)
  }
  const time=stamp(r.at)
  const tab=panel.querySelector('.switch36 [aria-pressed=true]')?.dataset.side
  const official=r.c==='223'&&/^https:\/\/www\.jleague\.jp\/match\/j1\/\d{4}\/\d{6}\/$/.test(r.xiUrl)
  const tff=r.c==='x151'&&r.state==='post'&&/^https:\/\/www\.tff\.org\/Default\.aspx\?(?:macID=\d+&pageID=29|macId=\d+&pageId=528)$/.test(r.xiUrl)
  const title=full?(r.state==='post'?'선발 기록':'선발 확정'):names[sides[0]?0:1]+' 선발'
  const info=node('small',title+' · ','stamp37')
  if(official||tff){
   const link=node('a',tff?'튀르키예축구협회 명단 ↗':'J리그 공식 발표 ↗')
   link.href=r.xiUrl;link.target='_blank';link.rel='noopener noreferrer'
   info.append(link)
  }else info.append(r.source)
  info.append(' · '+time)
  panel.replaceChildren(node('h2','선발 명단'),info,list)
  window.ccField36?.(panel,sides,names)
  if(tab==='1')panel.querySelector('.switch36 [data-side="1"]')?.click()
  const label=title+(full?' · 22명 보기 ↓':' · 11명 보기 ↓')
  const shortcut=document.querySelector('.link37')
  if(shortcut)shortcut.textContent=label
  else{
   const link=node('a',label,'link37')
   if(!panel.id)panel.id='lineup37'
   link.href='#'+panel.id
   document.querySelector('.hero33')?.append(link)
  }
 }
 function bind(key,g,names){
  const panel=[...document.querySelectorAll('#detail33 section')].find(n=>n.querySelector('h2')?.textContent==='선발 명단')
  if(!panel||g[3].length&&panel.querySelector('.squad33'))return
  fixtures.set(key,g)
  bound={key,panel,names}
  display();tick()
 }
 function live(key,l){
  if(!near(fixtures.get(key))||!valid(l))return
  local.set(key,{l,source:'ESPN',at:new Date(Date.now()).toISOString()})
  update()
 }
 function update(){
  document.querySelectorAll('[data-xi-game]').forEach(paint)
  display()
 }
 const sample=r=>Date.parse(r.collectedAt)||Date.parse(r.checked)
 const unnamedGoal=r=>r.events?.some(e=>['득점','PK 득점','자책골'].includes(e[3])&&
  (!e[4]||window.ccDay?.eventName?.(e[4])===''))
 // Do not let a missing live fixture, incomplete XI or an older mirror erase verified data.
 function usable(r){
  return r&&['pre','in','post'].includes(r.state)&&Number.isFinite(delta([r.t]))&&
   Array.isArray(r.score)&&r.score.length===(r.state==='pre'?0:2)&&r.score.every(n=>Number.isInteger(n)&&n>=0&&n<100)&&
   Array.isArray(r.names)&&r.names.length===2&&r.names.every(n=>typeof n==='string'&&n.trim())&&
   [r.events,r.stats,r.out,r.kr].every(Array.isArray)&&r.kr.every(p=>Array.isArray(p)&&typeof p[4]==='string')&&
   r.events.every(e=>Array.isArray(e)&&typeof e[3]==='string')&&r.stats.every(Array.isArray)
 }
 // The raw CDN can return the same object for several minutes despite a
 // different query. Each ten-second interval has its own path. A writer
 // populates nine successive paths from one verified batch (live146.py).
 const interval146=10000
 const tickNumber=ms=>Math.floor(ms/interval146)
 const livePath=(started,root)=>root+'live146/'+String(tickNumber(started)%72).padStart(2,'0')+'.json'
 const identity=(prev,r)=>['t','a','b','c'].every(k=>prev[k]===r[k])
 const activeRow=r=>r&&['in','pre'].includes(r.state)&&delta([r.t])>=-10&&delta([r.t])<=300
 function liveRows(data,started,baseline,monitor){
  const published=Date.parse(data?._meta?.publishedAt)
  const distance=tickNumber(started)-tickNumber(published)
  if(data?._meta?.live146!==1||!Number.isFinite(published)||distance<0||distance>=9||published>Date.now()+10000)return
  const rows={}
  for(const [id,r] of Object.entries(data)){
   if(!/^[1-9]\d{0,15}$/.test(id)||typeof r?.t!=='string'||!usable(r)||r.source!=='FotMob'||
      typeof r.u!=='string'||!/^\/matches\/[^?#\s]+#\d+$/.test(r.u)||!r.u.endsWith('#'+id)||
      ![r.a,r.b,r.c].every(x=>typeof x==='string'&&x)||r.a===r.b)continue
   const before=baseline[id],schedule=monitor.get(id)
   if(before&&!identity(before,r))continue
   if(schedule&&(r.t!==schedule[0]||r.a!==schedule[1]||r.b!==schedule[2]||r.c!==schedule[4]||
      schedule[3]?.length&&(r.state!=='post'||String(schedule[3])!==String(r.score))))continue
   // A recovered overseas fixture can be missing from the full file. Only
   // admit a new row with its own provider URL and an identified player.
   if(!before&&!schedule&&!r.kr.some(p=>p[4]&&[0,1].includes(p[0])&&
      baseline._meta?.registrations?.[p[1]]?.team===[r.a,r.b][p[0]]))continue
   const elapsed=delta([r.t]),checked=Date.parse(r.checked),time=sample(r)
   if(r.collectedAt!=null&&!Number.isFinite(Date.parse(r.collectedAt)))continue
   if(!Number.isFinite(checked)||!Number.isFinite(time)||time>published+10000||checked>published+10000||
      elapsed< -120||elapsed>(r.state==='post'?360:300))continue
   if(r.state==='in'&&(elapsed<0||Date.now()-time>120000))continue
   if(r.state==='pre'&&Date.now()-checked>600000)continue
   if(r.state==='post'){
    const final=Math.max(checked,Date.parse(r.finalChecked)||0,Date.parse(r.finishedAt)||0)
    if(elapsed<0||final>published+10000||Date.now()-final>1800000)continue
   }
   rows[id]=r
  }
  return Object.keys(rows).length?rows:null
 }
 async function readFeed(url,timeout,mirror=false){
  try{
   const res=await fetch(url,{headers:mirror?{Accept:'application/vnd.github.raw+json'}:{},
     cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(timeout)})
   if(!res.ok||res.headers.has('X-CC-Saved'))return
   return await res.json()
  }catch{}
 }
 function combine(data,previous=records){
  const result={...data}
  for(const [key,r] of Object.entries(data))if(/^\d+$/.test(key)&&!usable(r))delete result[key]
  for(const [key,prev] of Object.entries(previous)){
   if(!/^\d+$/.test(key))continue
   const next=result[key]
   if(!next){
    const age=delta([prev.t])
    if((prev.state==='post'&&(age<7200||bound?.key===key))||(age>=-120&&age<=300))result[key]=prev
    continue
   }
   if(!identity(prev,next)){
    if(Date.parse(prev.checked)>Date.parse(next.checked))result[key]=prev
    continue
   }
   const newer=Date.parse(next.checked),before=Date.parse(prev.checked),limit=Date.now()+60000
   // Raw and Pages can contain different revisions stamped in the same minute.
   if(newer===before&&(
      sample(prev)>sample(next)||
      sample(prev)===sample(next)&&next.state===prev.state&&next.score.join()===prev.score.join()&&
      prev.complete&&!unnamedGoal(prev)&&unnamedGoal(next)
   )){result[key]=prev;continue}
   if(!Number.isFinite(newer)||newer>limit||sample(next)>limit||(before<=limit&&before>newer)||
      (sample(prev)===sample(next)&&prev.clockDelayed&&next.state==='in'&&minute(next)<=minute(prev))||
      prev.state==='post'&&next.state!=='post'||prev.state==='in'&&next.state==='pre'){
    result[key]=prev;continue
   }
   if(prev.state==='in'&&next.state==='in'&&minute(next)<minute(prev)){
    const end=next.firstHalfEndMinute,elapsed=before-Date.parse(prev.t+':00+09:00')
    const verifiedBreak=next.clock==='HT'&&prev.clockDelayed&&prev.period!==2&&
     Number.isInteger(end)&&end>=45&&end<=75&&minute(prev)%100===0&&minute(prev)<=end*100&&
     elapsed>=0&&elapsed<=(end+1)*60000&&String(prev.score)===String(next.score)
    if(!verifiedBreak){result[key]={...prev,clockDelayed:true};continue}
   }
   if(!valid(next.l)&&(valid(prev.l)||partial(prev)&&!partial(next))){
    const kr=next.kr.map(p=>{
     const old=prev.kr.find(q=>q[0]===p[0]&&q[1]===p[1])
     return old?.[5]==='선발'&&['출전 미확인','명단 대기','출전'].includes(p[5])?[...p.slice(0,5),'선발']:p
    })
    result[key]={...next,kr,l:prev.l,partialXI:prev.partialXI,at:prev.at,xiUrl:prev.xiUrl,xiChecked:prev.xiChecked}
   }
  }
  return result
 }
 // One clock per page. Only look more often around the next 10s sample.
 // Use a new path per second so a pre-publication CDN hit cannot pin a
 // whole ten-second window. The regular feed and its fallback stay independent.
 // A slow response can finish after the first group was already shown.
 const collectionSeconds=10,probeWindowMs=collectionSeconds*2*1000
 // Give the publisher time to land before this second's CDN path is cached.
 const probeOffsetMs=400
 let timer148,reading148=false,lastSecond148=-1
 function anchor148(now,at=now){
  let first
  for(const row of Object.values(records)){
   if(row?.state!=='in'||row.clock==='HT'||row.lastAttempt||row.clockDelayed)continue
   const t=Date.parse(row.collectedAt)
   if(!Number.isFinite(t)||t>now+1000||at-t>=probeWindowMs)continue
   if(first==null||t<first)first=t
  }
  // A partial update leaves the older games due until their own window ends.
  return first
 }
 // Before the first live row there is no collection time to anchor to.
 // Check one shared slot every two seconds near kickoff, then stop if delayed.
 function kickoff148(now){
  let first
  for(const row of Object.values(records)){
   if(row?.state!=='pre'||row.lastAttempt||row.clockDelayed)continue
   const t=Date.parse(row.t+':00+09:00')
   if(!Number.isFinite(t)||now<t-600000||now>=t+600000)continue
   if(first==null||t<first)first=t
  }
  return first
 }
 function schedule148(){
  if(typeof window.setTimeout!=='function')return
  if(timer148!=null){window.clearTimeout(timer148);timer148=null}
  if(document.hidden||reading148)return
  const now=Date.now(),slot=Math.max(lastSecond148+1,Math.floor(now/1000))*1000+probeOffsetMs
  // Skip rows that expire before the next unused slot so later games stay scheduled.
  const at=Math.max(now,slot),anchor=anchor148(now,at),kickoff=kickoff148(at)
  if(!anchor&&!kickoff)return
  const due=anchor?anchor+collectionSeconds*1000:Infinity
  const start=kickoff?Math.max(kickoff,Math.ceil((slot-probeOffsetMs)/2000)*2000)+probeOffsetMs:Infinity
  const target=Math.min(start,Math.max(slot,due,Math.floor(due/1000)*1000+probeOffsetMs))
  timer148=window.setTimeout(probe148,Math.max(0,target-now))
 }
 async function probe148(){
  timer148=null
  const started=Date.now(),second=Math.floor(started/1000),anchor=anchor148(started)
  if(document.hidden||reading148)return
  const kickoff=kickoff148(started),opening=kickoff&&started>=kickoff&&second%2===0
  if((!opening&&(!anchor||started-anchor<collectionSeconds*1000))||second<=lastSecond148){schedule148();return}
  lastSecond148=second
  reading148=true
  try{
   const path=liveRoot+'live148/'+String(second%600).padStart(3,'0')+'.json'
   const data=await readFeed(path,1450)
   const age=second-Math.floor(Date.parse(data?._meta?.publishedAt)/1000)
   if(document.hidden||!(age>=0&&age<45))return
   const rows=liveRows(data,started,records,new Map([...fixtures,...domestic]))
   if(!rows)return
   // Compare at completion: a regular refresh or a second tab can win the race.
   const updates={}
   for(const [id,r] of Object.entries(rows)){
    const prev=records[id]
    const began=prev?.state==='pre'&&r.state==='in'&&Number.isFinite(Date.parse(r.collectedAt))
    if((prev?.state==='in'||began)&&identity(prev,r)&&r.state!=='pre'&&sample(r)>sample(prev))updates[id]=r
   }
   if(!Object.keys(updates).length)return
   const result=combine({...records,...updates})
   if(!Object.keys(updates).some(id=>sample(result[id])>sample(records[id])))return
   records=result
   document.dispatchEvent(new Event('cc-day'))
   update()
   // Reuse this base on navigation, but recheck it before treating it as fresh.
   if(fullAt&&records._meta?.form)try{
    sessionStorage.setItem('cc.day40',JSON.stringify({bucket:Math.floor(started/60000),fresh:false,fullAt,data:records}))
   }catch{}
  }catch{}finally{reading148=false;schedule148()}
 }
 // The API throttle covers the whole origin. Share its result for the same
 // two minutes, without replacing fixture identities, metadata or newer rows.
 const sharedKey='cc.mirrorMatches'
 function receiveMirror(value){
  try{
   const saved=JSON.parse(value),age=Date.now()-saved.at
   if(!(age>=0&&age<120000)||!records._meta?.form)return
   const data={...records}
   let changed=false
   for(const [id,r] of Object.entries(saved.rows)){
    const prev=records[id]
    if(!/^\d+$/.test(id)||!prev||!usable(r)||!identity(prev,r))continue
    const time=sample(r)
    if(!(time>sample(prev)&&time<=Date.now()+60000&&time>=saved.at-120000))continue
    data[id]=r;changed=true
   }
   if(changed){records=combine(data);document.dispatchEvent(new Event('cc-day'));update()}
  }catch{}
 }
 window.addEventListener('storage',e=>{if(e.key===sharedKey&&e.newValue)receiveMirror(e.newValue)})
 function tick(force=false){
  if(document.hidden)return
  if(inFlight){
   if(force!==true)return inFlight
   // A reconnect or explicit refresh during a mirror lookup must not be lost.
   // Collapse concurrent requests into one follow-up and wait for its result.
   if(!queued){
    const follow=()=>{queued=null;return tick(true)}
    queued=inFlight.then(follow,follow)
   }
   return queued
  }
  inFlight=Promise.resolve().then(()=>loadSnapshot(force)).finally(()=>{inFlight=null})
  return inFlight
 }
 async function loadSnapshot(force){
  update()
  const monitor=new Map([...fixtures,...domestic])
  const upcoming=[...monitor].filter(([id,g])=>near(g)&&records[id]?.state!=='post')
  const playing=upcoming.some(([,g])=>delta(g)>=0)||Object.values(records).some(r=>['in','pre'].includes(r?.state)&&delta([r.t])>=0&&delta([r.t])<=300)
  const urgent=playing||upcoming.length>0||Object.values(records).some(r=>r?.state==='pre'&&Math.abs(Date.parse(r.t+':00+09:00')-Date.now())<=7200000)
  // Count from request start. A slow response must not skip the next live poll.
  const started=Date.now()
  const cadence=playing?interval146:urgent?30000:300000
  if(loaded&&force!==true&&started-loaded<cadence-500)return
  const notice=document.getElementById('match-warning55')
  const health=data=>window.ccMatchHealth?.inspect(data,monitor)
  // Raw can trail Pages for several minutes. Compare again when a live check is due.
  const due=(data,minutes)=>Object.entries(data).some(([key,r])=>{
   if(!/^\d+$/.test(key)||!r)return false
   const elapsed=delta([r.t])
   // Check Pages after a missed pre-match cycle, including the kickoff boundary.
   if(minutes===1&&r.state==='pre'&&elapsed>=-120&&elapsed<1){
    const checked=Date.parse(r.checked)
    return !Number.isFinite(checked)||Date.now()-checked>=300000||
     (elapsed>=0&&checked<Date.parse(r.t+':00+09:00'))
   }
   const age=Date.now()-sample(r)
   return elapsed>=0&&elapsed<=300&&(
    (r.state==='pre'&&elapsed>=minutes)||(r.state==='in'&&
     (!Number.isFinite(age)||age>=minutes*60000||r.clockDelayed||r.complete===false||minutes===1&&unnamedGoal(r))))
  })
  const missing=data=>[...monitor].some(([id,g])=>near(g)&&!data[id])
  let fresh=false
  try{
   const bucket=Math.floor(Date.now()/60000)
   // Reuse the current minute across pages. Active games never use an older bucket.
   if(!loaded&&!force)try{
    const saved=JSON.parse(sessionStorage.getItem('cc.day40'))
    if(saved?.bucket===bucket&&saved.fresh===true&&saved.data?._meta?.form&&!missing(saved.data)&&!health(saved.data)?.problem&&!due(saved.data,1)){
     fresh=true
     records=combine(saved.data);loaded=started
     fullAt=Number.isFinite(saved.fullAt)&&saved.fullAt<=started?saved.fullAt:0
     document.dispatchEvent(new Event('cc-day'));update()
     if(!playing&&!Object.values(records).some(activeRow))return
    }
   }catch{}
   // The scheduled writer updates main independently of the Pages build.
   const mirror='https://api.github.com/repos/yyyy0124-cyber/chukguchanggo/contents/pulse/lineups.json?ref=main&m='+bucket
   const stale=data=>[...monitor].some(([id,g])=>near(g)&&!data[id])||Object.entries(data).some(([k,r])=>{
    const elapsed=delta([r?.t])
    const age=Date.now()-Date.parse(r?.checked)
    return /^\d+$/.test(k)&&['pre','in'].includes(r?.state)&&elapsed>=-120&&elapsed<=300&&
      (!Number.isFinite(age)||age< -60000||age>=15*60000)
   })
   const primary=origin+'?m='+bucket+(playing?'&q='+Math.floor(started%60000/interval146):'')
   const sources=[primary,'/pulse/lineups.json']
   const windowActive=playing||upcoming.some(([,g])=>delta(g)>=-10)||Object.values(records).some(activeRow)
   // The half-minute feed has no Pages build. Keep the independent main
   // snapshots for pre-match checks and immediate recovery during play.
   const primarySlot=livePath(started,feedRoot)
   const slot=playing||!windowActive?livePath(started,liveRoot):primarySlot
   // Keep a complete base for form, registration and calendar metadata.
   // While live, refresh that base every five minutes and on forced reload.
   // An invalid or incomplete batch falls through to the existing sources.
   const needBase=!fullAt||started-fullAt>=300000||force===true
   // Fetch concurrently on first load, so a slow full feed does not delay the slot request.
   const pending=windowActive&&needBase?readFeed(slot,2200):null
   let windowRead=false,covered=false
   if(windowActive&&!needBase)sources.unshift(slot)
   const accept=(snapshot,full)=>{
    fresh=!(health(snapshot)?.problem??stale(snapshot))&&!due(snapshot,5)
    records=snapshot
    if(full)fullAt=started
    schedule148()
    if(fullAt&&records._meta?.form)try{sessionStorage.setItem('cc.day40',JSON.stringify({bucket,fresh,fullAt,data:records}))}catch{}
    loaded=started
    document.dispatchEvent(new Event('cc-day'))
    update()
   }
   const applyWindow=async base=>{
    windowRead=true
    const data=await (pending||readFeed(slot,2200))
    const validate=body=>{
     try{return liveRows(body,started,base,monitor)}catch{return null}
    }
    let rows=validate(data)
    if(slot!==primarySlot&&(!rows||Object.entries(base).some(([id,r])=>activeRow(r)&&
       (!rows[id]||r.state==='in'&&started-sample(rows[id])>=45000)))){
     const backup=validate(await readFeed(primarySlot,1800))
     if(backup)rows=rows?combine(backup,rows):backup
    }
    if(!rows)return
    // A different tab may have delivered a newer mirror while this request was in flight.
    const current=combine(base)
    covered=Object.entries(current).every(([id,r])=>!activeRow(r)||rows[id])
    return combine({...current,...rows},current)
   }
   // During frequent commits Pages can skip multiple builds. Share the API
   // cooldown across tabs and keep the memory guard if storage is disabled.
   if(urgent)sources.push(mirror)
   for(const url of sources){
    if(url===slot){
     const snapshot=await applyWindow(records)
     if(snapshot){
      accept(snapshot,false)
      if(covered&&fresh&&!due(snapshot,1)&&!missing(snapshot))break
     }
     continue
    }
    // Primary failed. Show any independently matched scores before waiting
    // for Pages or the mirror, and still fetch the missing base metadata.
    if(url==='/pulse/lineups.json'&&pending&&!windowRead){
     const snapshot=await applyWindow(records._meta?.form?records:{_meta:{form:{}}})
     if(snapshot)accept(snapshot,false)
    }
    if(url===mirror){
     const now=Date.now()
     try{
      const last=Number(localStorage.getItem('cc.mirror46'))
      if(last>lastMirror&&last<=now)lastMirror=last
     }catch{}
     if(now-lastMirror<120000){
      try{receiveMirror(localStorage.getItem(sharedKey))}catch{}
      if(records._meta?.form)fresh=!(health(records)?.problem??stale(records))&&!due(records,5)
      continue
     }
     lastMirror=now
     try{localStorage.setItem('cc.mirror46',String(now))}catch{}
    }
    try{
     const data=await readFeed(url,url.startsWith('/')?7000:3500,url===mirror)
     if(url===mirror&&(!data?._meta?.form||data.type==='file'))continue
     if(!data?._meta?.form||!Object.keys(data).some(k=>/^\d+$/.test(k)))continue
     let snapshot=combine(data)
     if(!Object.keys(snapshot).some(k=>/^\d+$/.test(k)))continue
     if(!windowRead&&(windowActive||Object.values(snapshot).some(activeRow))){
      snapshot=await applyWindow(snapshot)||combine(snapshot)
     }
     accept(snapshot,true)
     if(url===mirror)try{
      const at=Date.now(),rows={}
      for(const [id,r] of Object.entries(records)){
       if(/^\d+$/.test(id)&&usable(r)&&Date.parse(r.checked)>=at-120000&&delta([r.t])>=-120&&delta([r.t])<=300)rows[id]=r
      }
      localStorage.setItem(sharedKey,JSON.stringify({at,rows}))
     }catch{}
     if(url===primary&&(due(snapshot,1)||missing(snapshot)))continue
     // Allow the normal one-minute collection plus a short publication margin.
     // If raw and Pages both trail it, use the shared mirror slot now (still once per 120s).
     if(url!==mirror&&(!fresh||due(snapshot,playing?1.1:1.5)))continue
     break
    }catch{}
   }
   update()
  }finally{
   if(playing&&!fresh)window.ccLive?.tick?.()
   if(notice){
    notice.hidden=fresh
    if(!fresh){
     const state=health(records)
     const at=state?.oldest
     const detail=state?.stopped?.length?'경기 시간이 갱신되지 않아 다시 확인하고 있어요.':state?.missing.length?'일정과 경기 자료를 대조하고 있어요.':state?.overdue.length?'경기 시작·종료를 확인하고 있어요.':'경기 정보 갱신이 늦어지고 있어요.'
     const oldest=Number.isFinite(at)&&at<=Date.now()+60000?' · 실시간 대상 중 가장 이른 기록 '+stamp(at):''
     notice.textContent=detail+oldest
    }
   }
  }
 }
 // Use a registered schedule only when the match has its own working detail route.
 function scheduled(includeResults=false){
  const rows=[]
  for(const [key,g] of fixtures){
   const age=delta(g)
   const upcomingCup=cups.has(g[4])&&!g[3]?.length&&age>=-4320&&age<0
   const final=g[3]?.length&&age>=0&&(includeResults||records[key]&&age<7200)
   if(!upcomingCup&&!final&&!(age>=-120&&age<=300))continue
   const [t,a,b,result,c]=g,teams=cups.get(c),clubs=window.ccClubs30
   if(!teams&&!window.ccPulse?.games?.[key])continue
   const names=[a,b].map(id=>teams?.[id]?.[0]||clubs?.[id]?.short||clubs?.[id]?.name)
   if(!names.every(Boolean))continue
   const league=({'42':'챔피언스리그','73':'유로파리그','130':'MLS','223':'J1리그'})[c]||clubs?.[a]?.league
   const score=Array.isArray(result)?result:String(result).match(/^([0-9]{1,2})\s*[-–]\s*([0-9]{1,2})$/)?.slice(1).map(Number)||[]
   if(!league||score.length&&(score.length!==2||!score.every(n=>Number.isInteger(n)&&n>=0&&n<100)))continue
   rows.push([key,{t,a,b,c,score,names,league,kr:[],stats:[],events:[],scheduled:true,state:score.length?'post':'pre'}])
  }
  return rows
 }
 window.ccLineups={validArchive:r=>usable(r)&&(!r.l||valid(r.l)),stamp,scheduled,registerDomestic,withdraw:key=>{if(local.delete(key))update()},mark,bind,registerCup,live,tick,refresh:()=>{loaded=0;return tick(true)},records:()=>records,restore:(k,r)=>{records[k]=r;update()}}
 document.addEventListener('visibilitychange',()=>{schedule148();tick()})
 window.addEventListener('online',()=>tick(true))
 window.addEventListener('pageshow',tick)
 setInterval(tick,10000)
 window.ccLineups.ready=tick()
})()
