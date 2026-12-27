;(()=>{
 'use strict'
 const dayMs=86400000,minute=60000,hour=60*minute,base='/teams/data41/subscriptions/'
 const dateOf=t=>new Date(t+9*hour).toISOString().slice(0,10)
 const midnight=d=>Date.parse(d+'T00:00:00+09:00')
 const shift=(d,n)=>dateOf(midnight(d)+n*dayMs)
 const weekday=d=>new Date(d+'T00:00:00Z').getUTCDay()
 const num=v=>String(v).padStart(2,'0')
 const days='일월화수목금토'
 const fmt=d=>+d.slice(5,7)+'월 '+Number(d.slice(8,10))+'일 '+days[weekday(d.slice(0,10))]+'요일'
 const flag=s=>({cancelled:'취소',postponed:'연기',pending:'일정 확인 중',tbd:'시간 미정'})[s]||''
 const when=(t,state)=>t.slice(0,10).replaceAll('-','.')+' '+(t.slice(11)||'')+(flag(state)?' · '+flag(state):'')
 function span(day,view){
  if(view==='day')return [day]
  const first=view==='week'?day:day.slice(0,8)+'01'
  const start=shift(first,-weekday(first))
  const last=shift(first,32).slice(0,8)+'01'
  const n=view==='week'?7:Math.ceil((midnight(last)-midnight(start))/(dayMs*7))*7
  return Array.from({length:n},(_,i)=>shift(start,i))
 }
 function move(day,view,direction){
  if(view!=='month')return shift(day,(view==='week'?7:1)*direction)
  const first=day.slice(0,8)+'01',dest=shift(first,direction>0?32:-1).slice(0,8)+'01'
  const last=shift(shift(dest,32).slice(0,8)+'01',-1)
  return dest.slice(0,8)+num(Math.min(+day.slice(8),+last.slice(8)))
 }
 function overlaps(rows){
  const set=new Set()
  const timed=rows.filter(r=>!r.state&&Number.isFinite(r.ms)).sort((a,b)=>a.ms-b.ms)
  for(let i=1;i<timed.length;i++){
   const a=timed[i-1],b=timed[i]
   if(b.ms-a.ms<2*hour){set.add(a.id);set.add(b.id)}
  }
  return set
 }
 const calendar=typeof module!=='undefined'&&module.exports?require('./broadcast.js'):window.ccBroadcast
 function collect(data,fav){
  const direct=new Set(Object.keys(data.teams).filter(k=>fav.clubs.includes(data.teams[k][1])))
  const subscribed=new Set(direct)
  for(const p of fav.players)if(data.players[p])subscribed.add(data.players[p])
  const rows=[]
  for(const [key,[t,a,b,code,state,title,url]] of Object.entries(data.events)){
   const ids=calendar?.savedIds?.(data,key)||calendar?.fixtureIds?.(data,key)||[key],id=ids[0]
   if(id!==key)continue
   const teams=ids.length===1?[a,b]:[...new Set(ids.flatMap(k=>data.events[k]?.slice(1,3)||[]).filter(Boolean))]
   const personal=teams.some(k=>direct.has(k))||fav.players.some(k=>data.players[k]&&teams.includes(data.players[k])&&calendar?.eligible?.(data,k,t)!==false)
   const inherited=personal||fav.comps.includes(code)
   if(!(fav.picks?.has(ids,inherited)??inherited))continue
   const ms=t.length===16?Date.parse(t+':00+09:00'):NaN
   rows.push({id,ids,t,date:t.slice(0,10),ms,a,b:b||teams[1],personal,inherited,state,title,
    url,code,league:data.leagues[code]||code})
  }
  return {subscribed,rows:rows.sort((a,b)=>a.t.localeCompare(b.t))}
 }
 if(typeof module!=='undefined'&&module.exports){module.exports={collect,overlaps,move,span,dateOf};return}
 const root=document.getElementById('plan'),alarms=window.ccKickoff,tv=window.ccBroadcast
 function el(tag,cls='',text=''){
  const n=document.createElement(tag)
  if(cls)n.className=cls
  if(text)n.textContent=text
  return n
 }
 function btn(label,action,cls=''){
  const b=el('button',cls,label);b.type='button';b.onclick=action;return b
 }
 function link(label,url,external=false){
  const a=el('a','',label);a.href=url
  if(external){a.target='_blank';a.rel='noopener noreferrer'}
  return a
 }
 const store=(k,v)=>{try{localStorage.setItem(k,v)}catch{}}
 const read=k=>{try{return localStorage.getItem(k)}catch{return null}}
 const selected=k=>{try{const arr=JSON.parse(read('cc.favorite'+k+'.v1'));return Array.isArray(arr)?arr:[]}catch{return []}}
 const favorites=()=>({clubs:selected('Clubs'),players:[...selected('Players'),...selected('Atlas')],comps:selected('Leagues'),picks:window.ccMatchPicks})
 function subscription(tid,name){
  const wrap=el('div','cal-subscribe'),desc=el('p','cal-muted')
  if(!/^\d+$/.test(tid))return wrap
  const url='https://chukguchanggo.com'+base+tid+'.ics'
  const address=el('input')
  address.value=url;address.readOnly=true;address.setAttribute('aria-label',name+' 구독 주소')
  address.onclick=()=>address.select()
  const msg=el('p','cal-muted')
  msg.setAttribute('role','status')
  const copy=btn('주소 복사',async()=>{
   try{await navigator.clipboard.writeText(url);msg.textContent='구독 주소를 복사했어요.'}
   catch{address.focus();address.select();msg.textContent='선택한 주소를 길게 누르거나 복사해 주세요.'}
  })
  const actions=el('div','cal-links')
  actions.append(link('아이폰 구독 ↗',url.replace('https:','webcal:')),link('구글 캘린더 ↗','https://calendar.google.com/calendar/u/0/r/settings/addbyurl',true),copy)
  desc.textContent='아이폰에서는 구독을 확인하세요. 구글은 PC에서 주소를 복사한 뒤 ‘URL로 추가’에 붙여 넣으세요. 일정 변경이 앱에 반영되기까지 시간이 걸릴 수 있어요.'
  wrap.append(el('b','',name+' · 구단 일정 구독'),actions,address,msg,desc)
  return wrap
 }
 window.ccSubscription=subscription
 if(!root)return
 const today=()=>dateOf(Date.now())
 const url=new URLSearchParams(location.search)
 const valid=d=>/^\d{4}-\d\d-\d\d$/.test(d)&&Number.isFinite(midnight(d))&&dateOf(midnight(d))===d
 const saved=read('cc.calendarView')
 let view=['month','week','day'].includes(saved)?saved:'week'
 let cursor=valid(url.get('date'))?url.get('date'):today(),data,rows=[],mine=new Set(),changes=[],conflicts=new Set(),initialized=false
 const board=el('section','cal-board'),bottom=el('div','cal-bottom'),note=el('p','cal-muted'),history=el('details','cal-changes'),subscribe=el('details','cal-clubs')
 const title=el('h2','','내 경기 달력'),top=el('header','cal-top'),tabs=el('div','cal-tabs')
 let broadcasts=new Map(),people=[],savedTV=false,fav,guideSource,savedCalendar=false
 const watch=link('오늘의 중계 →','/watch/')
 watch.className='cal-watch'
 const manage=el('div','cal-links')
 manage.append(watch,link('＋ 선수','/?favorites=1&select=choose'),link('＋ 구단','/?favorites=1&select=teams'),link('＋ 대회','/?favorites=1&select=leagues'))
 for(const [id,name] of [['month','월간'],['week','주간'],['day','일간']]){
  const b=btn(name,()=>{view=id;store('cc.calendarView',id);draw()})
  b.dataset.view=id;tabs.append(b)
 }
 top.append(title,tabs)
 const toolbar=el('div','cal-toolbar'),back=btn('‹',()=>navigate(-1)),next=btn('›',()=>navigate(1)),current=btn('오늘',()=>pick(today())),month=el('b')
 const start=btn('다음 경기',()=>{const r=rows.find(r=>r.ms>Date.now()&&!r.state);if(r)pick(r.date)})
 toolbar.append(back,month,next,current,start)
 const body=el('div','cal-body'),grid=el('div','cal-grid'),agenda=el('div','cal-agenda')
 const dayHeading=el('h3'),matches=el('div','cal-list')
 const controls=el('div','cal-control'),remind=alarms.selector(),help=el('p','cal-muted','화면 알림은 축구창고를 열어 둔 동안 동작해요. 알림 시간은 아래 내 알림에서 변경할 수 있어요.')
 const toast=el('p','cal-muted');toast.setAttribute('role','status')
 controls.append(el('b','','시작 전 알림'),remind)
 dayHeading.setAttribute('aria-live','polite')
 agenda.append(dayHeading,matches,controls,help,toast)
 body.append(grid,agenda);board.append(top,toolbar,body,note,manage)
 bottom.append(history,subscribe)
 function navigate(n){pick(move(cursor,view,n))}
 function pick(date,focus=false){
  cursor=date;draw()
  if(focus)grid.querySelector('[aria-pressed=true]')?.focus({preventScroll:true})
 }
 function item(row){
  const box=el('article','cal-match'),clock=el('strong','cal-time',row.t.slice(11)||'미정'),info=el('div')
  const status=flag(row.state)|| (changes.some(h=>row.ids.includes(h[0]))?'변경':'')
  const title=tv?.title(row.title)||row.title,a=link(title,row.url)
  info.append(el('small','',row.league))
  if(row.state&&row.state!=='tbd')info.append(el('b','',title))
  else info.append(a)
  if(status)info.append(el('span','cal-badge',status))
  if(conflicts.has(row.id))info.append(el('span','cal-badge','시간 겹침'))
  if(!row.state&&tv){
   const channel=broadcasts.get(row.id)
   const matches=people.filter(p=>fav.players.map(String).includes(p.id)&&[row.a,row.b].includes(data.players[p.id])&&tv.eligible?.(data,p.id,row.t)!==false)
   for(const p of matches){
    const shortcut=link('★ '+p.name+' 중계 일정 ›','/watch/?player='+encodeURIComponent(p.id)+'&date='+row.date)
    shortcut.className='favorite107'
    info.append(shortcut)
   }
   if(channel?.target){
    const btn=link(tv.description(channel)+' ↗',channel.target,true)
    btn.className='cal-tv'
    info.append(btn)
    if(savedTV)info.append(el('small','','저장된 중계 정보'))
   }else if(channel)info.append(el('small','',tv.description(channel)))
   if(channel?.notice)info.append(el('small','notice107',channel.notice))
   if(channel?.airtime&&channel.airtime!==row.t)info.append(el('small','','방송 시작 '+channel.airtime.slice(5).replace('T',' ')))
   const sleep=window.ccRest107?.button(row)
   if(sleep)info.append(sleep)
  }
  const side=el('div','cal-side145')
  side.append(clock)
  const star=fav.picks?.button(row.ids,row.inherited,title)
  if(star)side.append(star)
  box.append(side,info)
  const prior=alarms.read()[row.id]
  if((!row.state&&row.ms>Date.now())||prior&&row.state){
   const toggle=btn(prior?'해제':'알림',async()=>{
    toggle.disabled=true
    const ok=await alarms.toggle(row.id,title,row.ms,row.url,remind.value)
    draw()
    toast.textContent=!ok?'알림 설정을 저장할 수 없어요.':prior?'알림을 해제했어요.':title+' · 시작 '+remind.selectedOptions[0].textContent+' 알림을 설정했어요.'
   },'cal-alarm')
   toggle.setAttribute('aria-label',title+(prior?' 알림 해제':' 경기 알림 설정'))
   toggle.setAttribute('aria-pressed',String(!!prior))
   if(prior)info.append(el('small','',row.state?'알림 중지':(prior.lead||60)+'분 전 알림'))
   box.append(toggle)
  }
  return box
 }
 function draw(){
  watch.href='/watch/?date='+cursor
  watch.textContent=cursor===today()?'오늘의 중계 →':'이날의 중계 →'
  toast.textContent=''
  for(const b of tabs.children)b.setAttribute('aria-pressed',String(view===b.dataset.view))
  month.textContent=cursor.slice(0,4)+'년 '+Number(cursor.slice(5,7))+'월'
  for(const [b,n] of [[back,'이전'],[next,'다음']])b.setAttribute('aria-label',n+' '+({week:'주',day:'날',month:'달'})[view])
  const byDay=new Map()
  for(const x of rows){if(!byDay.has(x.date))byDay.set(x.date,[]);byDay.get(x.date).push(x)}
  grid.replaceChildren()
  body.dataset.mode=view
  if(view!=='day'){
   for(const d of days)grid.append(el('span','',d))
   for(const day of span(cursor,view)){
    const games=byDay.get(day)||[],b=btn('',()=>pick(day,true))
    b.dataset.date=day
    b.setAttribute('aria-label',fmt(day)+' · '+games.length+'경기')
    b.setAttribute('aria-pressed',String(day===cursor))
    if(day===today())b.setAttribute('aria-current','date')
    if(day.slice(0,7)!==cursor.slice(0,7))b.className='cal-adjacent'
    b.append(el('b','',String(+day.slice(8))),el('small','',games.length?games.length+'경기':''))
    if(games.some(g=>g.state||conflicts.has(g.id)||broadcasts.get(g.id)?.notice))b.classList.add('cal-attention')
    grid.append(b)
   }
  }
  const set=byDay.get(cursor)||[]
  start.disabled=!rows.some(r=>r.ms>Date.now()&&!r.state)
  dayHeading.textContent=fmt(cursor)+' · '+set.length+'경기'
  matches.replaceChildren(...set.map(item))
  if(!set.length){
   const paused=fav.players.length&&fav.players.every(k=>data.players[k]===null)&&!fav.clubs.length&&!fav.comps.length
   matches.append(el('p','cal-muted',rows.length?'이날은 등록된 경기가 없어요.':paused?'관심 선수의 소속팀이 정해지면 경기 일정이 표시돼요.':'경기 옆 별을 누르거나 관심 선수·구단·대회를 선택하면 일정이 여기에 표시돼요.'))
  }
  controls.hidden=help.hidden=!matches.querySelector('.cal-alarm')
  note.textContent='한국시간 기준 · 경기당 2시간으로 겹침을 계산해요. 소속팀 일정이며 선수 출전은 미정이에요.'
 }
 function showHistory(){
  const notices=rows.filter(r=>r.ms>Date.now()&&broadcasts.get(r.id)?.notice)
  const summary=el('summary','','일정 변경 이력 · '+changes.length+'건'+(notices.length?' / 중계 변경 '+notices.length+'건':''))
  history.replaceChildren(summary)
  for(const row of notices){
   const channel=broadcasts.get(row.id)
   const b=btn('',()=>{pick(row.date);board.scrollIntoView({block:'center'})},'cal-change')
   b.append(el('b','',tv.title(row.title)),el('span','',channel.notice),el('small','',channel.changed.replace('T',' ')+' 확인'))
   history.append(b)
  }
  if(!changes.length&&!notices.length)history.append(el('p','cal-muted','기록을 시작한 뒤 확인된 변경이 없어요.'))
  for(const [id,t,state,after,now,at] of changes){
   const b=btn('',()=>{pick(after.slice(0,10));board.scrollIntoView({block:'center'})},'cal-change')
   const event=data.events[id]||data.events[data.aliases?.[id]]
   if(!event)continue
   b.append(el('b','',tv?.title(event[5])||event[5]),el('span','',when(t,state)+' → '+when(after,now)),el('small','',at.slice(0,16).replace('T',' ')+' 확인'))
   history.append(b)
  }
 }
 function clubs(){
  const menu=el('select'),out=el('div')
  menu.setAttribute('aria-label','일정을 구독할 구단')
  const all=Object.keys(data.teams).sort((a,b)=>Number(mine.has(b))-Number(mine.has(a))||data.teams[a][0].localeCompare(data.teams[b][0],'ko'))
  for(const id of all)menu.add(new Option((mine.has(id)?'★ ':'')+data.teams[id][0],id))
  const choice=url.get('team')||read('cc.subClub')
  if(all.includes(choice))menu.value=choice
  else if(!mine.size&&all.includes('9825'))menu.value='9825'
  const render=()=>out.replaceChildren(subscription(menu.value,data.teams[menu.value][0]))
  menu.onchange=()=>{store('cc.subClub',menu.value);render()}
  render()
  subscribe.id='subscribe'
  subscribe.replaceChildren(el('summary','','아이폰·구글 캘린더 구독'),menu,out)
  if(location.hash==='#subscribe'||url.has('team'))subscribe.open=true
 }
 function refreshFavorites(){
  if(!data)return
  const focused=matches.contains(document.activeElement)&&document.activeElement.matches('[data-match-pick]')
  const firstSelection=!initialized||!rows.length
  fav=favorites()
  const result=collect(data,fav)
  const changedClubs=mine.size!==result.subscribed.size||[...mine].some(k=>!result.subscribed.has(k))
  rows=result.rows;mine=result.subscribed
  const ids=new Set(rows.flatMap(x=>x.ids))
  changes=(data.history||[]).filter(h=>ids.has(h[0])).reverse()
  conflicts=overlaps(rows)
  if(firstSelection&&!valid(url.get('date'))&&!rows.some(x=>x.date===today())){
   const first=rows.find(x=>x.ms>Date.now()&&!x.state)
   if(first)cursor=first.date
  }
  if(!initialized||changedClubs)clubs()
  if(!initialized){root.replaceChildren(board,bottom);initialized=true}
  showHistory();draw()
  document.dispatchEvent(new CustomEvent('cc-plan145',{detail:{data,rows}}))
  if(focused)(grid.querySelector('[aria-pressed=true]')||tabs.querySelector('[aria-pressed=true]')).focus({preventScroll:true})
  if(tv&&rows.length&&guideSource!==data){
   const source=guideSource=data
   tv.load(source).then(({guide,saved,people:roster})=>{
    if(data!==source)return
    savedTV=saved||savedCalendar
    people=roster;broadcasts=guide;showHistory();draw()
   }).catch(()=>{if(guideSource===source)guideSource=undefined})
  }
 }
 let busy=false,loaded=0
 async function reload(){
  if(busy)return
  busy=true
  try{
   const res=await fetch(base+'index.json',{cache:'no-cache',signal:AbortSignal.timeout(10000)})
   if(!res.ok)throw Error()
   const next=await res.json()
   broadcasts=new Map()
   savedCalendar=res.headers.get('X-CC-Saved')==='1'
   data=next;window.ccRest107?.check(data);alarms.apply(data);alarms.tick()
   // Registering each fresh calendar emits cc-match-picks synchronously.
   if(window.ccMatchPicks?.calendar)window.ccMatchPicks.calendar(data)
   else refreshFavorites()
   loaded=Date.now()
  }catch{
   const p=el('p','cal-muted','달력을 갱신하지 못했어요. 아래 일정 목록도 확인해 주세요. ')
   p.append(btn('다시 확인',reload))
   if(initialized)note.replaceChildren(p)
   else root.replaceChildren(p)
  }finally{busy=false}
 }
 root.append(el('p','cal-muted','관심 일정을 확인하고 있어요.'))
 reload()
 setInterval(()=>{if(!document.hidden){if(Date.now()-loaded>300000)reload();else if(initialized&&!root.contains(document.activeElement))draw()}},60000)
 document.addEventListener('cc-kickoffs128',()=>{if(initialized)draw()})
 for(const event of ['cc-match-picks','cc-favorites','cc-clubs','cc-leagues'])document.addEventListener(event,refreshFavorites)
 addEventListener('storage',e=>{if(initialized&&e.key==='cc.matchAlerts.v1')draw()})
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-loaded>300000)reload()})
})()
