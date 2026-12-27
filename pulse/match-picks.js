// Explicit choices take precedence over a followed player, club or competition.
// Keep the original home storage format so upgrades and older tabs agree.
;(()=>{
 'use strict'
 if(window.ccMatchPicks)return
 const key='cc.homeMatches.v1',events='cc.events93'
 const follows=['cc.favoriteClubs.v1','cc.favoriteLeagues.v1','cc.favoritePlayers.v1','cc.favoriteAtlas.v1']
 const valid=id=>typeof id==='string'&&/^[a-z0-9_.:-]{1,96}$/i.test(id)
 const array=id=>(Array.isArray(id)?id:[id]).filter(v=>typeof v==='string'||typeof v==='number').map(String).filter(valid)
 function read(k){
  try{return JSON.parse(localStorage.getItem(k))}catch{return null}
 }
 function load(){
  const rows=read(key)
  return new Map(Array.isArray(rows)?rows.filter(v=>Array.isArray(v)&&valid(v[0])&&typeof v[1]==='boolean').slice(-150):[])
 }
 let choices=load(),temporary=false,calendar
 const changed=()=>document.dispatchEvent(new Event('cc-match-picks'))
 function sync(e){
  if(e.key&&e.key!==key&&!follows.includes(e.key))return
  if(!temporary)choices=load()
  changed()
 }
 window.addEventListener('storage',sync)
 window.addEventListener('pageshow',e=>{if(e.persisted)sync(e)})
 function ids(id,record){
  const tv=window.ccBroadcast
  return (tv?.savedIds||tv?.fixtureIds)?.(calendar,String(id),record)||[String(id)]
 }
 function override(id){
  if(!choices.size)return
  const keys=array(id)
  if(keys.length===1)return choices.get(keys[0])
  // An older tab might have changed just one member of a group.
  let result
  for(const [k,on] of choices)if(keys.includes(k))result=on
  return result
 }
 const has=(id,inherited=false)=>override(id)??!!inherited
 function notice(message){
  const box=document.createElement('div')
  box.className='pickNotice145';box.setAttribute('role','status')
  document.body.append(box);box.textContent=message
  setTimeout(()=>box.remove(),5000)
 }
 // Link choices from older home tabs and clicks made before the guide arrived.
 // Only add missing aliases. Newer explicit removals keep their priority.
 function linkSaved(){
  if(!calendar||!choices.size||!window.ccDay)return false
  const rows=window.ccLineups?.records?.()||{},pending=[]
  for(const [id,on] of choices){
   if(!/^\d+$/.test(id)||!rows[id]||calendar.events[id])continue
   for(const alias of ids(id,rows[id]))if(!choices.has(alias))pending.push([alias,on])
  }
  if(!pending.length)return false
  if(!temporary)choices=load()
  for(const [alias,on] of pending)if(!choices.has(alias))choices.set(alias,on)
  save()
  return true
 }
 document.addEventListener('cc-day',()=>{if(linkSaved())changed()})
 function set(id,on){
  const keys=array(id)
  if(!keys.length||typeof on!=='boolean')return
  if(!temporary)choices=load()
  for(const k of keys){choices.delete(k);choices.set(k,on)}
  save();changed()
 }
 function save(){
  while(choices.size>150)choices.delete(choices.keys().next().value)
  try{localStorage.setItem(key,JSON.stringify([...choices]));temporary=false}
  catch{temporary=true;notice('저장 공간을 사용할 수 없어 이 탭에서만 반영돼요.')}
 }
 function inherited(id,r){
  const row=calendar?.events?.[id]
  const values=i=>{const v=read(follows[i]);return Array.isArray(v)?v.map(String):[]}
  const code=({'eng.1':'47','esp.1':'87','ger.1':'54','ita.1':'55','fra.1':'53','kor.1':'9080','kor.2':'9116'})[r.c]||String(r.c||'').replace(/^x/,'')
  if(values(1).some(k=>k===code||k===String(row?.[3]||'')))return true
  const sides=[r.a,r.b,row?.[1],row?.[2]].filter(Boolean).map(String)
  for(const tid of sides.slice()){
   const club=calendar?.teams?.[tid]?.[1]
   if(club)sides.push(club)
  }
  for(const k of [...values(2),...values(3)]){
   const player=r.kr?.find(p=>String(p[4]).replace(/^atlas\//,'')===k)
   if(player&&(player[3]==='대한민국'||r.state==='post'))return true
   if(window.ccBroadcast?.eligible?.(calendar,k,r.t)===false)continue
   if(player)return true
   const tid=calendar?.players?.[k]
   if(tid&&(sides.includes(String(tid))||sides.includes(calendar.teams?.[tid]?.[1])))return true
  }
  return values(0).some(k=>{
   const club=window.ccClubs30?.[k]
   return sides.includes(k)||club&&r.names?.some(n=>n===club.name||n===club.short)
  })
 }
 function icon(path){
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),p=document.createElementNS(ns,'path')
  for(const [k,v] of Object.entries({viewBox:'0 0 24 24',width:19,height:19,'aria-hidden':true,fill:'none',stroke:'currentColor','stroke-width':1.8,'stroke-linejoin':'round','stroke-linecap':'round'}))svg.setAttribute(k,v)
  p.setAttribute('d',path);svg.append(p)
  return svg
 }
 function button(id,followed,title){
  const keys=array(id),b=document.createElement('button'),on=has(keys,followed)
  b.type='button';b.className='matchPick145';b.dataset.matchPick=keys[0]
  b.setAttribute('aria-pressed',String(on));b.setAttribute('aria-label',title+' 관심 경기')
  b.title=on?'관심 경기 해제':'관심 경기 추가'
  b.append(icon('M12 2l3.1 6.6 7.3 1-5.3 5.1 1.3 7.1-6.4-3.5-6.4 3.5 1.3-7.1L1.6 9.6l7.3-1Z'))
  b.onclick=e=>{
   e.stopPropagation()
   const focused=document.activeElement===b
   set(keys,!on)
   if(focused)requestAnimationFrame(()=>{
    if(document.activeElement!==document.body)return
    const next=[...document.querySelectorAll('[data-match-pick]')].find(el=>keys.includes(el.dataset.matchPick))
    next?.focus({preventScroll:true})
   })
  }
  return b
 }
 window.ccMatchPicks={ids,override,has,inherited,set,button,any:()=>[...choices.values()].includes(true),
  get players(){return calendar?.players},
  get schedule(){return calendar},
  calendar(data){if(data?.events&&calendar!==data){calendar=data;linkSaved();changed()}}}


 // A star never grants permission or creates a subscription.
 const alertOn=id=>!!read(events)?.games?.[id]
 function paint(){
  const games=read(events)?.games||{}
  for(const b of document.querySelectorAll('[data-match-alert]')){
   const on=!!games[b.dataset.matchAlert]
   b.setAttribute('aria-pressed',String(on))
   b.title=on?'경기 알림 변경':'경기 알림 설정'
   const label=b.querySelector('span')
   if(label)label.textContent=on?'알림 켜짐':'경기 알림'
  }
 }
 async function alerts(){
  if(window.ccNotify93)return
  await window.ccFavorites?.loadAlerts?.()
  if(!window.ccNotify93)throw Error('알림 모듈 로드 실패')
 }
 function alarm(id,r,compact=false){
  if(!/^\d{1,16}$/.test(id)||r.state==='post'||!r.t||r.names?.length!==2)return
  const b=document.createElement('button'),on=alertOn(id)
  b.type='button';b.className='alertPick145';b.dataset.matchAlert=id
  b.setAttribute('aria-haspopup','dialog');b.setAttribute('aria-pressed',String(on))
  b.setAttribute('aria-label',r.names.join(' 대 ')+' 경기 알림')
  b.title=on?'경기 알림 변경':'경기 알림 설정'
  b.append(icon('M18 9a6 6 0 0 0-12 0c0 6-3 6-3 8h18c0-2-3-2-3-8M10 21h4M12 2v1'))
  if(!compact){
   const label=document.createElement('span')
   label.textContent=on?'알림 켜짐':'경기 알림';b.append(label)
  }
  b.onclick=async()=>{
   if(b.getAttribute('aria-busy')==='true')return
   b.setAttribute('aria-busy','true')
   try{
    await alerts()
    const latest=window.ccDay?.snapshot().get(String(id))||r
    const slot=calendar?.events?.[ids(id,r)[0]]
    if(slot&&(slot[4]||slot[0].length===10)){notice('경기 시간이 확정되면 알림을 설정할 수 있어요.');return}
    const current=slot&&latest.state==='pre'&&slot[0]!==latest.t?{...latest,t:slot[0]}:latest
    if(!window.ccAlerts93.validGame(current)||current.state==='post'){notice('이 경기는 알림을 설정할 수 없어요.');return}
    window.ccNotify93.open(String(id),current)
   }catch{notice('알림 설정을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.')}
   finally{b.removeAttribute('aria-busy')}
  }
  return b
 }
 Object.assign(window.ccMatchPicks,{alarm,alertOn})
 const labels165={pending:'잠정 일정',tbd:'시간 미정',postponed:'경기 연기',cancelled:'경기 취소'}
 function schedule165(hero,id,r,keys){
  const row=calendar?.events?.[keys[0]]
  const pre=r.state==='pre'&&hero.dataset.phase==='pre'
  const status=pre&&(row?row[4]||(row[0].length===10?'tbd':''):window.ccLineups?.records?.()?._meta?.statuses159?.[id])
  const flag=status&&Object.hasOwn(labels165,status)?labels165[status]:''
  const when=row?.[0]||hero.dataset.kick
  const moved=pre&&row&&row[0]!==hero.dataset.kick?.slice(0,16)
  const stamp=hero.querySelector(':scope > small'),badge=hero.querySelector('#state44')
  if(pre&&stamp&&when){
   if(!stamp.dataset.original165)stamp.dataset.original165=stamp.textContent
   const date=when.slice(0,10).replaceAll('-','.')
   const text=flag?date+(status==='pending'?' · 시간 미정':''):moved?date+' · '+when.slice(11,16)+' 한국시간':stamp.dataset.original165
   if(stamp.textContent!==text)stamp.textContent=text
   if(badge&&(flag||hero.dataset.held165)&&badge.textContent!==(flag||'경기 예정'))badge.textContent=flag||'경기 예정'
  }
  if(flag)hero.dataset.held165=flag
  else delete hero.dataset.held165
  const old=document.getElementById('alarm34')
  if(old&&pre&&old.hidden!==!!(flag||moved))old.hidden=!!(flag||moved)
  return flag?null:moved?{...r,t:when}:r
 }
 function detail(){
  const hero=document.querySelector('#detail33 .hero33')
  if(!hero||!window.ccDay)return
  const {matchId,kick,pair,phase,roster}=hero.dataset
  const id=matchId||(calendar&&roster&&window.ccBroadcast?.resolve(calendar,null,kick?.slice(0,16),pair,roster))
  if(!valid(id))return
  const r=window.ccDay.snapshot().get(id)||window.ccDay.calendar97(id)||
   {t:kick?.slice(0,16),names:pair?.split(' vs '),state:phase,url:location.pathname+location.search}
  if(r.names?.length!==2)return
  const keys=ids(id,r),picked=has(keys,inherited(id,r)),old=hero.querySelector('.matchTools145')
  const ready=schedule165(hero,id,r,keys)
  const signature=JSON.stringify([keys,picked,r.state,ready?.t,r.names])
  if(old?.dataset.signature===signature)return
  const tools=document.createElement('div'),star=button(keys,picked,r.names.join(' 대 '))
  tools.className='matchTools145';tools.dataset.signature=signature
  star.append(document.createTextNode(picked?'관심 경기 해제':'관심 경기 추가'))
  tools.append(star)
  const bell=ready&&alarm(id,ready)
  if(bell)tools.append(bell)
  if(old)old.replaceWith(tools)
  else hero.append(tools)
 }
 if(location.pathname.startsWith('/match/')){
  window.ccMatchPicks.detail=detail
  for(const name of ['cc-match-hero','cc-match-picks','cc-day','cc-live-tick','cc-clubs'])document.addEventListener(name,detail)
  document.addEventListener('DOMContentLoaded',detail)
 }
 function resume(){
  paint()
  if(!document.getElementById('ticker91')||window.ccNotify93)return
  const o=read(events)
  if(o?.players?.length||Object.keys(o?.games||{}).length)alerts().catch(()=>{})
 }
 document.addEventListener('cc-alerts128',paint)
 window.addEventListener('storage',e=>{if(!e.key||e.key===events)resume()})
 window.addEventListener('pageshow',resume)
})()
