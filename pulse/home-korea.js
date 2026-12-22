// A single schedule shared with the TV guide. Only verified match-specific listings get external links.
;(()=>{
 'use strict'
 const strip=document.getElementById('kr121')
 if(!strip)return
 const list=strip.querySelector('.krList'),prev=strip.querySelector('.krPrev'),next=strip.querySelector('.krNext')
 const index=strip.querySelector('.krIndex'),day=window.ccDay
 const el=(tag,cls,text)=>{
  const n=document.createElement(tag)
  if(cls)n.className=cls
  if(text)n.textContent=text
  return n
 }
 const clock=t=>Date.parse(t+':00+09:00')
 const iso=t=>new Date(t+32400000).toISOString().slice(0,10)
 const slug=id=>String(id).replace(/^atlas\//,'')
 const schedule='/players/schedule/'
 const guideUrl='/watch/'
 let scheduleData,tv,saved=false,photos={},current=[],sig,frame,failed=false
 const dialog=el('dialog','krSheet')
 dialog.setAttribute('aria-labelledby','krName121')
 document.body.append(dialog)
 dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
 function link(url,label,cls){
  const a=el('a',cls,label)
  a.href=url
  if(url.startsWith('https://')){a.target='_blank';a.rel='noopener'}
  return a
 }
 function avatar(id){
  const image=window.ccHomePhotos59?.portrait(id)
  if(image)return image
  const icon=el('span','krNoPhoto')
  icon.setAttribute('aria-hidden','true')
  if(window.ccIcon42)icon.append(window.ccIcon42('players',24))
  return icon
 }
 function collect(){
  const now=Date.now(),today=iso(now),tomorrow=iso(now+86400000)
  const picked=new Map(),done=new Set()
  function add(key,t,id,name,pair,url,info,r,p){
   const when=clock(t),token=id+'@'+t
   if(!Number.isFinite(when)||!name||!pair||when<now-18000000||done.has(token)||picked.has(token))return
   if(r?.state==='post'){done.add(token);return}
   const live=!!r&&day.live(r)
   if(!live&&when<now-10800000&&r?.state!=='in')return
   const role=p?.[5],waiting=!live&&when<=now
   const tag=live?[r.clock,role&&role!=='명단 대기'?role:'경기 중'].filter(Boolean).join(' '):
    waiting?'상황 확인 중':role==='선발'?'선발 확정':(['벤치','명단 제외'].includes(role)?role:'')
   const stamp=live?'진행 중':waiting?'시작 확인 중':(t.startsWith(today)?'':t.startsWith(tomorrow)?'내일 ':t.slice(5,10).replace('-','.')+' ')+t.slice(11)
   const official=info?.type==='official'&&!saved&&!info.withdrawn&&info.source
   const provider=official?info.name:info?.withdrawn?'편성 취소':info?.type==='guide'&&!saved?'편성 대기':'중계 미정'
   picked.set(token,{token,key,t,id,name,pair,url,live,tag,stamp,official,provider,score:live?r.score.join(' : '):'',role,waiting,meta:live?{t,a:r.a,b:r.b,names:r.names,kr:r.kr}:null})
  }
  const games=day?.uniqueFixtures([...day.snapshot()])||[]
  for(const [k,r] of games){
   for(const p of r.kr||[]){
    const id=slug(p[4])
    const code=scheduleData&&window.ccBroadcast.resolve(scheduleData,k,r.t,null,id)
    const f=scheduleData?.events[code]
    if(f&&(f[4]||f[0]!==r.t||!f.slice(1,3).includes(scheduleData.players[id])))continue
    add(k,r.t,id,p[2],r.names.join(' vs '),day.href(k,r),tv?.get(code),r,p)
   }
  }
  if(scheduleData){
   const members=new Map()
   for(const [id,team] of Object.entries(scheduleData.players)){
    if(!team||!photos[id]?.name)continue
    if(!members.has(team))members.set(team,[])
    members.get(team).push(id)
   }
   for(const [key,[t,a,b,,state,pair,url]] of Object.entries(scheduleData.events)){
    if(state||!pair||!/^\/(?:match|live|players|teams|competitions)\//.test(url)||clock(t)<=now)continue
    for(const id of [...members.get(a)||[],...members.get(b)||[]])
     add(key,t,id,photos[id].name,window.ccBroadcast.title(pair),url,tv.get(key))
   }
  }
  const sorted=[...picked.values()].sort((a,b)=>Number(b.live)-Number(a.live)||a.t.localeCompare(b.t)||a.name.localeCompare(b.name,'ko'))
  const soon=sorted.filter(g=>g.live||g.waiting||g.t.startsWith(today)||g.t.startsWith(tomorrow))
  return (soon.length?soon:sorted).slice(0,12)
 }
 function blocked(g){
  if(!g.live)return false
  if(window.ccSpoiler)return window.ccSpoiler.protects(g.key,g.meta)
  try{return !!JSON.parse(localStorage.getItem('cc.spoiler.v1'))?.on}catch{return false}
 }
 function title(g){return g.score&&!blocked(g)?g.pair.replace(' vs ',' '+g.score+' '):g.pair.replace(' vs ',' · ')}
 function detail(g){
  const box=el('div','krInside'),head=el('div','kTop','해외파 경기 · 한국시간'),close=el('button','','×')
  close.setAttribute('aria-label','닫기')
  close.onclick=()=>dialog.close()
  head.append(close)
  const player=el('div','kPlayer'),text=el('div'),name=el('h2','',g.name)
  name.id='krName121'
  text.append(name,el('p','',title(g)))
  player.append(avatar(g.id),text)
  box.append(head,player)
  for(const [k,v] of [['경기 시작',g.t.slice(5).replace('-','.').replace('T',' ')],['출전 상황',blocked(g)?'결과 가림':g.tag||'명단 대기'],['국내 중계',g.provider]]){
   const row=el('div','kTv')
   row.append(el('span','',k),el('b','',v));box.append(row)
  }
  box.append(link(g.url,'경기 상세 보기 ›','kGo'),link(g.official||guideUrl,g.official?g.provider+' 공식 편성 ↗':'중계표 보기 ›','kMore'))
  dialog.dataset.token=g.token
  dialog.replaceChildren(box)
  if(!dialog.open)dialog.showModal()
 }
 function card(g){
  const item=el('article','krCard'+(g.live?' playing':'')),main=el('button','krMain')
  const info=el('span','krInfo'),head=el('span','krFirst')
  head.append(el('strong','',g.name))
  const tag=blocked(g)?'경기 중':g.tag
  if(tag)head.append(el('em',g.live?'on':g.role==='선발'?'start':'',tag))
  const teams=el('span','krMatch',title(g))
  teams.title=teams.textContent
  info.append(head,teams);main.append(avatar(g.id),info)
  main.onclick=()=>detail(g)
  main.setAttribute('aria-haspopup','dialog')
  const right=g.official?link(g.official,'','krRight'):el('button','krRight')
  if(!g.official)right.onclick=main.onclick
  right.setAttribute('aria-label',g.name+' '+g.stamp+' '+g.provider+(g.official?' 공식 편성 열기':' 경기 안내'))
  if(g.live&&g.official)right.append(el('span','now','중계 보기 ↗'),el('span','brand118',g.provider))
  else right.append(el('time','',g.stamp),el('span',g.official?'channel':'',g.provider+(g.official?' ↗':'')))
  item.append(main,right)
  return item
 }
 const step=()=>list.children[1]?list.children[1].offsetLeft-list.firstElementChild.offsetLeft:list.clientWidth
 function arrows(){
  const max=list.scrollWidth-list.clientWidth
  prev.disabled=list.scrollLeft<2
  next.disabled=list.scrollLeft>=max-2
  strip.querySelector('.krControl').hidden=max<2||!current.length
  const n=max>1&&next.disabled?current.length:Math.min(current.length,Math.round(list.scrollLeft/(step()||1))+1)
  index.textContent=n+' / '+current.length
 }
 function render(){
  frame=0
  const rows=collect(),first=rows[0]
  if(!first&&!scheduleData&&!failed)return
  const key=JSON.stringify([rows,!!window.ccHomePhotos59,rows.map(blocked),iso(Date.now()),saved])
  if(key===sig)return
  sig=key
  const pos=list.scrollLeft,active=list.contains(document.activeElement)&&document.activeElement
  const target=active&&current.find((_,i)=>list.children[i]?.contains(active))
  current=rows
  if(dialog.open){
   const match=rows.find(r=>r.token===dialog.dataset.token)
   if(match){detail(match);dialog.querySelector('button').focus({preventScroll:true})}
   else dialog.close()
  }
  const today=first&&(first.live||first.waiting||first.t.startsWith(iso(Date.now())))
  strip.querySelector('h2').textContent=today?'오늘의 해외파':'해외파 일정'
  strip.querySelector('small').textContent=saved?'저장된 일정':today?'한국시간':'다음 경기 · 한국시간'
  list.replaceChildren(...rows.map(card))
  strip.setAttribute('aria-busy','false')
  if(!first)list.append(link(schedule,failed?'해외파 일정 확인하기 ›':'해외파 전체 일정 보기 ›','krEmpty'))
  list.scrollLeft=pos
  arrows()
  if(target){
   const row=list.children[rows.findIndex(r=>r.token===target.token)]||list.firstElementChild
   ;(row?.querySelector(active.matches('.krRight')?'.krRight':'.krMain')||row)?.focus({preventScroll:true})
  }
 }
 const queue=()=>{if(!frame)frame=requestAnimationFrame(render)}
 const move=n=>list.scrollBy({left:n*step(),behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'})
 prev.onclick=()=>move(-1);next.onclick=()=>move(1)
 list.onscroll=arrows
 new ResizeObserver(arrows).observe(list)
 function names(){window.ccPhotoCatalog?.then(data=>{photos=data||{};queue()}).catch(()=>{})}
 document.addEventListener('cc-home-photos',names)
 document.addEventListener('cc-home-guide',e=>{
  const g=e.detail
  scheduleData=g.data;tv=g.guide;saved=g.saved;failed=g.failed
  names();queue()
 })
 for(const event of ['cc-live-tick','cc-fixtures67','cc-day','cc-spoiler','visibilitychange'])document.addEventListener(event,queue)
 window.ccLineups?.ready.then(queue)
 window.addEventListener('pageshow',queue)
 window.addEventListener('storage',e=>{if(!e.key||e.key==='cc.spoiler.v1')queue()})
 setInterval(()=>{if(!document.hidden)queue()},60000)
 setTimeout(()=>{if(!scheduleData){failed=true;queue()}},10000)
 names();queue()
})()
